"""Standalone database seeding script for ReSellX."""

from app.database.session import Base, SessionLocal, engine
import app.models  # noqa: F401
from app.services.seed import seed_database


def main() -> None:
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_database(db, compute_matches=True)
        print("ReSellX database seeded successfully with Ranchi demo data.")
    finally:
        db.close()


if __name__ == "__main__":
    main()

