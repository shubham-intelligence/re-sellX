from datetime import datetime, timedelta, timezone
import secrets
from typing import Any, Dict, List, Optional

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError, InvalidHashError
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.database.session import get_db
from app.models.models import Business, User

_ph = PasswordHasher()
bearer_scheme = HTTPBearer(auto_error=False)


def hash_password(password: str) -> str:
    return _ph.hash(password)


def verify_password(plain_password: str, password_hash: str) -> bool:
    if not password_hash:
        return False
    try:
        return _ph.verify(password_hash, plain_password)
    except (VerifyMismatchError, InvalidHashError):
        return False


def create_access_token(
    subject: str,
    role: str,
    extra_claims: Optional[Dict[str, Any]] = None,
    expires_minutes: Optional[int] = None,
) -> str:
    now = datetime.now(timezone.utc)
    expire = now + timedelta(
        minutes=expires_minutes or settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES
    )
    payload: Dict[str, Any] = {
        "sub": subject,
        "role": role,
        "iat": int(now.timestamp()),
        "exp": int(expire.timestamp()),
    }
    if extra_claims:
        payload.update(extra_claims)
    return jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def decode_access_token(token: str) -> Dict[str, Any]:
    try:
        payload = jwt.decode(
            token,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM],
        )
        if payload.get("typ") == "ephemeral_acct_sync":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid authentication token.",
            )
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired. Please login again.",
        )
    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token.",
        )


EPHEMERAL_SYNC_COOKIE = "resellx_acct_sync"


def _is_ephemeral_sqlite() -> bool:
    return settings.is_vercel and settings.DATABASE_URL.startswith("sqlite")


def build_ephemeral_user_claims(user: User) -> Dict[str, Any]:
    biz = user.business
    claims: Dict[str, Any] = {
        "email": user.email,
        "user_code": user.user_code,
        "full_name": user.full_name,
        "mobile": user.mobile,
        "locality": user.locality,
        "address": user.address,
    }
    if user.role == "seller" and biz:
        claims.update(
            {
                "shop_name": biz.shop_name,
                "business_type": biz.business_type,
                "pickup_address": biz.pickup_address,
                "license_number": biz.license_number,
                "business_description": biz.description,
                "verification_status": biz.verification_status,
            }
        )
    return claims


def decode_ephemeral_sync_cookie(request: Optional[Request]) -> List[Dict[str, Any]]:
    if not request or not _is_ephemeral_sqlite():
        return []
    raw_cookie = request.cookies.get(EPHEMERAL_SYNC_COOKIE)
    if not raw_cookie:
        return []
    try:
        data = jwt.decode(
            raw_cookie,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM],
        )
        if data.get("typ") != "ephemeral_acct_sync":
            return []
        accounts = data.get("accounts")
        return accounts if isinstance(accounts, list) else []
    except jwt.InvalidTokenError:
        return []


def encode_ephemeral_sync_cookie(
    existing_accounts: List[Dict[str, Any]], new_account: Dict[str, Any]
) -> str:
    filtered = [
        a
        for a in existing_accounts
        if isinstance(a, dict)
        and a.get("email") != new_account.get("email")
        and a.get("mobile") != new_account.get("mobile")
    ]
    merged = (filtered + [new_account])[-5:]
    now = datetime.now(timezone.utc)
    payload = {
        "typ": "ephemeral_acct_sync",
        "accounts": merged,
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(days=7)).timestamp()),
    }
    return jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)


def hydrate_user_record(db: Session, account_data: Dict[str, Any]) -> Optional[User]:
    email = str(account_data.get("email") or "").strip().lower()
    user_code = str(account_data.get("user_code") or "").strip()
    mobile = str(account_data.get("mobile") or "").strip() or None
    if not email:
        return None

    filters = [User.email == email]
    if user_code:
        filters.append(User.user_code == user_code)
    if mobile:
        filters.append(User.mobile == mobile)
    existing = db.query(User).filter(or_(*filters)).first()
    if existing:
        return existing

    role = str(account_data.get("role") or "buyer")
    if role not in ("buyer", "seller"):
        return None

    pw_hash = str(account_data.get("password_hash") or "") or hash_password(secrets.token_urlsafe(24))
    user = User(
        user_code=user_code or (f"buyer_{mobile}" if role == "buyer" and mobile else f"{role}_{secrets.token_hex(4)}"),
        role=role,
        full_name=str(account_data.get("full_name") or email.split("@")[0]),
        email=email,
        mobile=mobile,
        password_hash=pw_hash,
        locality=str(account_data.get("locality") or "Kanke Road"),
        address=str(account_data.get("address") or ""),
        is_active=True,
    )
    db.add(user)
    db.flush()

    if role == "seller":
        shop_name = str(account_data.get("shop_name") or user.full_name)
        pickup_address = str(account_data.get("pickup_address") or user.address or f"{user.locality}, Ranchi")
        contact = f"+91 {mobile}" if mobile else "+91 94311 00100"
        db.add(
            Business(
                user_id=user.id,
                seller_code=user.user_code,
                owner_name=user.full_name,
                shop_name=shop_name,
                business_type=str(account_data.get("business_type") or "Fresh Vegetables & Fruits"),
                locality=user.locality,
                pickup_address=pickup_address,
                contact_phone=contact,
                whatsapp=contact,
                license_number=str(account_data.get("license_number") or "Not Provided"),
                description=str(account_data.get("business_description") or ""),
                verification_status=str(account_data.get("verification_status") or "pending"),
            )
        )

    try:
        db.commit()
        db.refresh(user)
        return user
    except IntegrityError:
        db.rollback()
        return db.query(User).filter(User.email == email).first()


def _resolve_user_from_token(
    payload: Dict[str, Any],
    db: Session,
    request: Optional[Request] = None,
) -> Optional[User]:
    user_id_raw = payload.get("sub")
    claim_email = str(payload.get("email") or "").strip().lower()
    claim_code = str(payload.get("user_code") or "").strip()

    user: Optional[User] = None
    if user_id_raw:
        candidate = db.query(User).filter(User.id == int(user_id_raw)).first()
        if candidate and (not claim_email or candidate.email.lower() == claim_email):
            user = candidate

    if not user and claim_email:
        user = db.query(User).filter(User.email == claim_email).first()
    if not user and claim_code:
        user = db.query(User).filter(User.user_code == claim_code).first()

    if not user and _is_ephemeral_sqlite():
        # Hydrate across Vercel serverless instances when using ephemeral /tmp SQLite
        sync_accounts = decode_ephemeral_sync_cookie(request)
        matched_sync = next(
            (a for a in sync_accounts if str(a.get("email") or "").lower() == claim_email),
            None,
        )
        account_source = matched_sync or {
            "role": payload.get("role"),
            "email": claim_email,
            "user_code": claim_code,
            "full_name": payload.get("full_name"),
            "mobile": payload.get("mobile"),
            "locality": payload.get("locality"),
            "address": payload.get("address"),
            "shop_name": payload.get("shop_name"),
            "business_type": payload.get("business_type"),
            "pickup_address": payload.get("pickup_address"),
            "license_number": payload.get("license_number"),
            "business_description": payload.get("business_description"),
            "verification_status": payload.get("verification_status"),
        }
        user = hydrate_user_record(db, account_source)

    return user


def get_current_user_optional(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> Optional[User]:
    if not credentials or not credentials.credentials:
        return None
    payload = decode_access_token(credentials.credentials)
    if not payload.get("sub"):
        return None
    user = _resolve_user_from_token(payload, db, request)
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account is inactive or unavailable.",
        )
    return user


def get_current_user(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
        )
    payload = decode_access_token(credentials.credentials)
    if not payload.get("sub"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication payload.",
        )
    user = _resolve_user_from_token(payload, db, request)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found.",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been deactivated by an administrator.",
        )
    return user


def require_roles(*roles: str):
    def _role_guard(current_user: User = Depends(get_current_user)) -> User:
        if current_user.role not in roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Access denied. Required role: {', '.join(roles)}.",
            )
        return current_user

    return _role_guard

