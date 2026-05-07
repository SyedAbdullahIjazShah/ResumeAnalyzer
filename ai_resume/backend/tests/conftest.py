"""
API tests use the configured PostgreSQL database (see `.env` / `DATABASE_URL`).
Scoring runs use the stub engine only (no live LLM calls).
"""

from __future__ import annotations

import os

# Before ``Settings`` is instantiated, disable LLM keys so the pipeline stays on the stub.
os.environ["OPENAI_API_KEY"] = ""
os.environ["OPENAI_COMPAT_BASE_URL"] = ""

import uuid

import pytest
from fastapi.testclient import TestClient


@pytest.fixture
def client() -> TestClient:
    from app.main import app

    with TestClient(app) as c:
        yield c


@pytest.fixture
def random_email() -> str:
    return f"pytest_{uuid.uuid4().hex[:16]}@example.com"


@pytest.fixture
def registered_user(client: TestClient, random_email: str) -> dict:
    r = client.post(
        "/api/v1/auth/register",
        json={
            "email": random_email,
            "password": "testpass12",
            "full_name": "Pytest User",
        },
    )
    assert r.status_code == 201, r.text
    data = r.json()
    return {
        "email": random_email,
        "password": "testpass12",
        "token": data["access_token"],
        "user_id": data["user"]["id"],
    }


@pytest.fixture
def auth_headers(registered_user: dict) -> dict[str, str]:
    return {"Authorization": f"Bearer {registered_user['token']}"}
