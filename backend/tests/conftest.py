import os
from pathlib import Path

import pytest
from fastapi.testclient import TestClient


TEST_DB = Path(__file__).parent / "test.db"
os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB.as_posix()}"
os.environ["ENVIRONMENT"] = "test"
os.environ["FRONTEND_ORIGINS"] = "http://testserver"

from app.core.database import Base, engine  # noqa: E402
from app.core.rate_limit import auth_limiter  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture(autouse=True)
def clean_database():
    auth_limiter._events.clear()
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    yield
    Base.metadata.drop_all(engine)


@pytest.fixture
def client():
    with TestClient(app, base_url="http://testserver") as test_client:
        yield test_client


@pytest.fixture
def authenticated(client: TestClient):
    payload = {
        "email": "researcher@example.com",
        "auth_verifier": "A" * 43,
        "kdf": {
            "salt": "AQEBAQEBAQEBAQEBAQEBAQ",
            "memory_kib": 65536,
            "iterations": 3,
            "parallelism": 1,
            "key_version": 1,
            "algorithm": "Argon2id",
        },
    }
    response = client.post("/api/auth/register", json=payload)
    assert response.status_code == 201
    csrf = response.json()["csrf_token"]
    return client, {"X-CSRF-Token": csrf}

