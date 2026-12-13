from datetime import datetime, timedelta, timezone
import hashlib
import logging
import secrets
from typing import Any, Dict

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import (
    EPHEMERAL_SYNC_COOKIE,
    build_ephemeral_user_claims,
    create_access_token,
    decode_ephemeral_sync_cookie,
    encode_ephemeral_sync_cookie,
    get_current_user,
    hash_password,
    hydrate_user_record,
    verify_password,
)
from app.database.session import get_db
from app.models.models import Business, PasswordResetToken, User
from app.schemas.schemas import (
    AuthResponseOut,
    ChangePasswordRequest,
    ForgotPasswordRequest,
    LoginRequest,
    ProfileUpdateRequest,
    RegisterRequest,
    ResetPasswordRequest,
    UserSessionOut,
)
from app.services.serializers import build_user_session
from app.services.validation import (
    derive_stable_seller_code,
    normalize_email,
    normalize_phone,
)

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=AuthResponseOut, status_code=status.HTTP_201_CREATED)
def register(
    payload: RegisterRequest,
    request: Request,
    response: Response,
    db: Session = Depends(get_db),
):
    clean_email = normalize_email(payload.email)
    clean_phone = normalize_phone(payload.mobile)
    if len(clean_phone) != 10:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please provide a valid 10-digit Indian mobile number.",
        )

    existing = (
        db.query(User)
        .filter(or_(User.email == clean_email, User.mobile == clean_phone))
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this Email or Mobile Number already exists. Please login instead.",
        )

    if payload.role == "seller":
        if not payload.shop_name or not payload.pickup_address:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Seller registration requires Shop Name and Full Pickup Address.",
            )
        user_code = derive_stable_seller_code(clean_phone, clean_email)
    else:
        user_code = f"buyer_{clean_phone}"

    user = User(
        user_code=user_code,
        role=payload.role,
        full_name=payload.full_name.strip(),
        email=clean_email,
        mobile=clean_phone,
        password_hash=hash_password(payload.password),
        locality=payload.locality.strip() or "Kanke Road",
        address=(payload.pickup_address or payload.address or "").strip(),
        is_active=True,
    )
    db.add(user)
    db.flush()

    if payload.role == "seller":
        business = Business(
            user_id=user.id,
            seller_code=user_code,
            owner_name=payload.full_name.strip(),
            shop_name=payload.shop_name.strip(),  # type: ignore[union-attr]
            business_type=(payload.business_type or "Fresh Vegetables & Fruits").strip(),
            locality=payload.locality.strip() or "Kanke Road",
            pickup_address=payload.pickup_address.strip(),  # type: ignore[union-attr]
            contact_phone=f"+91 {clean_phone}",
            whatsapp=f"+91 {clean_phone}",
            license_number=(payload.license_number or "Not Provided").strip() or "Not Provided",
            description=(payload.business_description or "").strip(),
            verification_status="pending",
        )
        db.add(business)

    db.commit()
    db.refresh(user)

    token = create_access_token(
        subject=str(user.id),
        role=user.role,
        extra_claims=build_ephemeral_user_claims(user),
    )

    if settings.is_vercel and settings.DATABASE_URL.startswith("sqlite"):
        sync_record = {
            "role": user.role,
            "password_hash": user.password_hash,
            **build_ephemeral_user_claims(user),
        }
        existing_sync = decode_ephemeral_sync_cookie(request)
        sync_cookie_val = encode_ephemeral_sync_cookie(existing_sync, sync_record)
        response.set_cookie(
            key=EPHEMERAL_SYNC_COOKIE,
            value=sync_cookie_val,
            httponly=True,
            secure=True,
            samesite="lax",
            max_age=7 * 24 * 3600,
            path="/api",
        )

    return AuthResponseOut(
        ok=True,
        access_token=token,
        session=build_user_session(user),
    )


@router.post("/login", response_model=AuthResponseOut)
def login(payload: LoginRequest, request: Request, db: Session = Depends(get_db)):
    raw_id = payload.identifier.strip()
    clean_email = normalize_email(raw_id)
    clean_phone = normalize_phone(raw_id)

    query = db.query(User)
    if len(clean_phone) == 10 and "@" not in raw_id:
        user = query.filter(User.mobile == clean_phone).first()
    else:
        user = query.filter(User.email == clean_email).first()

    if not user and settings.is_vercel and settings.DATABASE_URL.startswith("sqlite"):
        for acct in decode_ephemeral_sync_cookie(request):
            acct_email = str(acct.get("email") or "").strip().lower()
            acct_phone = normalize_phone(str(acct.get("mobile") or ""))
            if (len(clean_phone) == 10 and "@" not in raw_id and acct_phone == clean_phone) or (
                acct_email and acct_email == clean_email
            ):
                user = hydrate_user_record(db, acct)
                break

    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials. Please verify your identifier and password.",
        )

    if payload.role and user.role != payload.role:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"This account belongs to the '{user.role}' portal, not '{payload.role}'.",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is deactivated. Please contact ReSellX support.",
        )

    token = create_access_token(
        subject=str(user.id),
        role=user.role,
        extra_claims=build_ephemeral_user_claims(user),
    )
    return AuthResponseOut(
        ok=True,
        access_token=token,
        session=build_user_session(user),
    )


@router.post("/logout")
def logout() -> Dict[str, Any]:
    return {"ok": True, "message": "Logged out successfully. Discard client JWT token."}


@router.get("/me", response_model=UserSessionOut)
def get_me(current_user: User = Depends(get_current_user)):
    return build_user_session(current_user)


@router.put("/profile", response_model=UserSessionOut)
def update_profile(
    payload: ProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()
    if payload.locality is not None:
        current_user.locality = payload.locality.strip()
    if payload.address is not None:
        current_user.address = payload.address.strip()
    if payload.mobile is not None:
        clean_phone = normalize_phone(payload.mobile)
        if len(clean_phone) != 10:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Mobile number must contain 10 digits.",
            )
        conflict = (
            db.query(User)
            .filter(User.mobile == clean_phone, User.id != current_user.id)
            .first()
        )
        if conflict:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Mobile number is already registered with another user.",
            )
        current_user.mobile = clean_phone

    if current_user.role == "seller" and current_user.business:
        biz = current_user.business
        if payload.shop_name is not None:
            biz.shop_name = payload.shop_name.strip()
        if payload.business_type is not None:
            biz.business_type = payload.business_type.strip()
        if payload.locality is not None:
            biz.locality = payload.locality.strip()
        if payload.pickup_address is not None:
            biz.pickup_address = payload.pickup_address.strip()
        if payload.license_number is not None:
            biz.license_number = payload.license_number.strip()
        if payload.business_description is not None:
            biz.description = payload.business_description.strip()
        if payload.mobile is not None and current_user.mobile:
            biz.contact_phone = f"+91 {current_user.mobile}"
            biz.whatsapp = f"+91 {current_user.mobile}"

    db.commit()
    db.refresh(current_user)
    return build_user_session(current_user)


@router.post("/change-password")
def change_password(
    payload: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not verify_password(payload.current_password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )
    current_user.password_hash = hash_password(payload.new_password)
    db.commit()
    return {"ok": True, "message": "Password updated successfully."}


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    raw_id = payload.identifier.strip()
    clean_email = normalize_email(raw_id)
    clean_phone = normalize_phone(raw_id)

    user = (
        db.query(User)
        .filter(
            or_(
                User.email == clean_email,
                User.mobile == clean_phone if len(clean_phone) == 10 else False,
            )
        )
        .first()
    )

    if not user:
        return {
            "ok": True,
            "mode": settings.PASSWORD_RESET_MODE,
            "message": "If an account exists for that identifier, password reset instructions have been generated.",
        }

    raw_token = secrets.token_urlsafe(24)
    token_hash = hashlib.sha256(raw_token.encode("utf-8")).hexdigest()
    reset_record = PasswordResetToken(
        user_id=user.id,
        token_hash=token_hash,
        expires_at=datetime.now(timezone.utc) + timedelta(minutes=30),
        used=False,
    )
    db.add(reset_record)
    db.commit()

    response: Dict[str, Any] = {
        "ok": True,
        "mode": settings.PASSWORD_RESET_MODE,
        "message": "Password reset token generated.",
    }
    if settings.PASSWORD_RESET_MODE == "development":
        logger.info("DEV PASSWORD RESET TOKEN for %s: %s", user.email, raw_token)
        response["dev_reset_token"] = raw_token
        response["note"] = "Development mode: use dev_reset_token with POST /api/auth/reset-password."
    return response


@router.post("/reset-password")
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    token_hash = hashlib.sha256(payload.token.strip().encode("utf-8")).hexdigest()
    record = (
        db.query(PasswordResetToken)
        .filter(
            PasswordResetToken.token_hash == token_hash,
            PasswordResetToken.used == False,  # noqa: E712
        )
        .first()
    )
    now = datetime.now(timezone.utc)
    if not record:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or already used password reset token.",
        )

    exp = record.expires_at
    if exp.tzinfo is None:
        exp = exp.replace(tzinfo=timezone.utc)
    if exp < now:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password reset token has expired.",
        )

    user = db.query(User).filter(User.id == record.user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    user.password_hash = hash_password(payload.new_password)
    record.used = True
    db.commit()
    return {"ok": True, "message": "Password has been reset successfully. Please login."}

