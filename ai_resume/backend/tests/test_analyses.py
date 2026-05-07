from __future__ import annotations

from fastapi.testclient import TestClient


def test_analyses_requires_auth(client: TestClient) -> None:
    r = client.get("/api/v1/analyses")
    assert r.status_code == 401


def test_create_draft_and_list(
    client: TestClient,
    auth_headers: dict[str, str],
) -> None:
    jd = "We need strong Python, FastAPI, and PostgreSQL experience."
    draft = client.post(
        "/api/v1/analyses/draft",
        json={"job_description": jd},
        headers=auth_headers,
    )
    assert draft.status_code == 201, draft.text
    row = draft.json()
    assert row["status"] == "pending"
    assert row["jd_source_type"] == "text"
    assert jd in (row.get("jd_source_value") or "")

    listed = client.get("/api/v1/analyses", headers=auth_headers)
    assert listed.status_code == 200
    ids = {item["id"] for item in listed.json()}
    assert row["id"] in ids


def test_create_analysis_with_resume_txt(
    client: TestClient,
    auth_headers: dict[str, str],
) -> None:
    resume_bytes = b"""
    Jane Doe
    Software Engineer with Python, FastAPI, and SQLAlchemy experience.
    Built REST APIs and deployed with Docker.
    """
    jd = "Looking for Python backend developer with API design skills."
    files = {"resume": ("resume.txt", resume_bytes, "text/plain")}
    data = {"job_description": jd}
    r = client.post(
        "/api/v1/analyses",
        files=files,
        data=data,
        headers=auth_headers,
    )
    assert r.status_code == 201, r.text
    body = r.json()
    assert body["status"] in ("completed", "failed")
    if body["status"] == "completed":
        assert body.get("overall_score") is not None
        assert body.get("resume_text")
