import os
import shutil
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
LOCAL_DB_PATH = os.path.join(BASE_DIR, "autostock.db")

env_db_url = os.getenv("DATABASE_URL")
if env_db_url:
    # Normalize legacy postgres:// URLs for SQLAlchemy 2.x
    if env_db_url.startswith("postgres://"):
        env_db_url = env_db_url.replace("postgres://", "postgresql://", 1)
    DATABASE_URL = env_db_url
elif os.getenv("VERCEL") or os.getenv("VERCEL_ENV"):
    # Vercel serverless filesystem is read-only outside /tmp
    TMP_DB_PATH = "/tmp/autostock.db"
    if not os.path.exists(TMP_DB_PATH) and os.path.exists(LOCAL_DB_PATH):
        try:
            shutil.copyfile(LOCAL_DB_PATH, TMP_DB_PATH)
        except Exception:
            pass
    DATABASE_URL = f"sqlite:///{TMP_DB_PATH}"
else:
    DATABASE_URL = f"sqlite:///{LOCAL_DB_PATH}"

connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}

engine = create_engine(
    DATABASE_URL,
    connect_args=connect_args
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
