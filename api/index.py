import os
import sys

# Ensure backend directory is on sys.path so relative imports in backend/main.py resolve
ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BACKEND_DIR = os.path.join(ROOT_DIR, "backend")
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from database import Base, engine  # noqa: E402
from seed_data import seed_database  # noqa: E402
from main import app  # noqa: E402, F401

# Ensure tables and demo seed exist on serverless cold start
try:
    Base.metadata.create_all(bind=engine)
    seed_database()
except Exception as exc:
    print(f"Vercel cold-start DB note: {exc}")
