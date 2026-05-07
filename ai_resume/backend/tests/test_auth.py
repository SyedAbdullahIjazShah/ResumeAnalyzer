from __future__ import annotations

from fastapi.testclient import TestClient


def test_register_and_login(client: TestClient, random_email: str) -> None:
    reg = client.post(
        "/api/v1/auth/register",
        json={
            "email": random_email,
            "password": "longpassword1",
            "full_name": "Test User",
        },
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    assert token

    login = client.post(
        "/api/v1/auth/login",
        json={"email": random_email, "password": "longpassword1"},
    )
    assert login.status_code == 200
    assert login.json()["access_token"]


def test_register_duplicate_email(client: TestClient, random_email: str) -> None:
    body = {
        "email": random_email,
        "password": "longpassword1",
        "full_name": "First",
    }
    assert client.post("/api/v1/auth/register", json=body).status_code == 201
    dup = client.post("/api/v1/auth/register", json=body)
    assert dup.status_code == 400
    assert "already exists" in dup.json()["detail"].lower()


def test_login_wrong_password(client: TestClient, random_email: str) -> None:
    client.post(
        "/api/v1/auth/register",
        json={
            "email": random_email,
            "password": "correcthorse",
            "full_name": "Test",
        },
    )
    bad = client.post(
        "/api/v1/auth/login",
        json={"email": random_email, "password": "wrongpassword"},
    )
    assert bad.status_code == 401
