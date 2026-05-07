# Test Cases — AI Resume Analyzer

**Document version:** 1.0  
**Project:** Full-stack AI Resume Analyzer (Next.js frontend, FastAPI backend, PostgreSQL)  
**Prepared for:** Course / project submission  

---

## Cover sheet (fill before PDF export)

| Field | Value |
|--------|--------|
| Student / Team name | _________________________ |
| ID / Roll (if applicable) | _________________________ |
| Submission date | _________________________ |
| **GitHub repository URL** | _________________________ |
| Assessor / Course | _________________________ |

---

## 1. Scope and references

| Item | Description |
|------|-------------|
| **System under test** | Resume upload, job description intake, authentication, scoring pipeline, analysis persistence |
| **API base URL (local)** | `http://127.0.0.1:8000` |
| **Frontend URL (local)** | `http://127.0.0.1:3000` or `http://localhost:3000` |
| **API prefix** | `/api/v1` |
| **Automated tests** | `ai_resume/backend/tests/` (pytest), `frontend/src/app/page.test.tsx` (Vitest) |

---

## 2. Test environment prerequisites

| ID | Precondition |
|----|----------------|
| PRE-01 | PostgreSQL installed; database created per `LOCAL_SETUP_GUIDE.md` |
| PRE-02 | Backend `.env` with valid `DATABASE_URL`, `SECRET_KEY`, `CORS_ORIGINS` |
| PRE-03 | Backend dependencies installed (`pip install -r requirements.txt`); Alembic migrations applied (`alembic upgrade head`) |
| PRE-04 | Frontend `.env.local` contains `NEXT_PUBLIC_API_URL=http://127.0.0.1:8000` (or matching backend host) |
| PRE-05 | Frontend dependencies installed (`npm install`) |

---

## 3. Functional test cases — Backend API

| TC ID | Module | Scenario | Priority | Preconditions | Test steps | Expected result | Actual result | Pass/Fail |
|-------|--------|----------|----------|---------------|------------|-----------------|---------------|-----------|
| TC-BE-001 | Health | Root liveness | High | Backend running | `GET /` | HTTP 200; JSON `message` contains `AI Resume Analyzer` | | |
| TC-BE-002 | Health | Health check | High | Backend running | `GET /health` | HTTP 200; `{"status":"ok"}` | | |
| TC-BE-003 | Health | Database connectivity | High | DB running, `DATABASE_URL` valid | `GET /health/db` | HTTP 200; `status` ok; `database` connected | | |
| TC-BE-004 | Auth | Register new user | High | Unique email | `POST /api/v1/auth/register` JSON: `email`, `password` (≥8 chars), `full_name` | HTTP 201; body has `access_token`, `user` with `id`, `email` | | |
| TC-BE-005 | Auth | Register duplicate email | High | Same email already registered | Repeat TC-BE-004 with same email | HTTP 400; detail mentions account exists | | |
| TC-BE-006 | Auth | Login success | High | User from TC-BE-004 | `POST /api/v1/auth/login` with correct credentials | HTTP 200; `access_token` returned | | |
| TC-BE-007 | Auth | Login wrong password | High | Valid user exists | `POST /api/v1/auth/login` wrong password | HTTP 401 | | |
| TC-BE-008 | Auth | Protected route without token | High | None | `GET /api/v1/analyses` without `Authorization` | HTTP 401 | | |
| TC-BE-009 | Analyses | Create draft (JD only) | High | Valid JWT | `POST /api/v1/analyses/draft` JSON `job_description` | HTTP 201; `status` pending; `jd_source_type` text | | |
| TC-BE-010 | Analyses | List analyses | High | Valid JWT; draft exists | `GET /api/v1/analyses` with Bearer token | HTTP 200; array includes created analysis `id` | | |
| TC-BE-011 | Analyses | One-shot analyze (TXT resume + JD) | High | Valid JWT | `POST /api/v1/analyses` multipart: file `resume` (.txt), form `job_description` | HTTP 201; `status` `completed` or `failed`; if completed, `overall_score` and `resume_text` present | | |
| TC-BE-012 | Analyses | Get analysis by id | Medium | Valid JWT; known `analysis_id` | `GET /api/v1/analyses/{id}` | HTTP 200; same id; belongs to user | | |
| TC-BE-013 | Analyses | Get foreign analysis id | Medium | Valid JWT; random UUID not owned | `GET /api/v1/analyses/{id}` | HTTP 404 | | |
| TC-BE-014 | Scoring (unit) | Stub scorer bounds | Medium | pytest environment | Run `tests/test_scoring.py` | Scores in 0–100; `analysis_engine` stub | | |

---

## 4. Functional test cases — Frontend (UI)

| TC ID | Module | Scenario | Priority | Preconditions | Test steps | Expected result | Actual result | Pass/Fail |
|-------|--------|----------|----------|---------------|------------|-----------------|---------------|-----------|
| TC-FE-001 | Landing | Home page renders | High | `npm run dev` | Open `/` | Heading “AI Resume Analyzer”; links to dashboard and auth | | |
| TC-FE-002 | Auth | Register flow | High | Backend up | Open `/auth`; register with valid fields | Redirect toward dashboard or success; token stored | | |
| TC-FE-003 | Auth | Login flow | High | User exists | Open `/auth`; login | Access to dashboard | | |
| TC-FE-004 | Dashboard | Unauthenticated guard | High | No token in storage | Open `/dashboard` | Redirect to `/auth` | | |
| TC-FE-005 | Dashboard | Analyze flow | High | Logged in; backend up | Enter JD text; attach `.txt` resume; submit analyze | Loading states; result shows score/summary or error message | | |
| TC-FE-006 | Dashboard | Logout | Medium | Logged in | Click logout | Session cleared; return to auth | | |

---

## 5. Integration & non-functional

| TC ID | Module | Scenario | Priority | Preconditions | Test steps | Expected result | Actual result | Pass/Fail |
|-------|--------|----------|----------|---------------|------------|-----------------|---------------|-----------|
| TC-IN-001 | Integration | CORS browser call | High | Frontend origin in `CORS_ORIGINS` | From browser console on frontend origin, `fetch` to `/health` with `credentials` if used | No CORS block; 200 | | |
| TC-NF-001 | Security | Password not returned | High | Register | Inspect JSON response | No `password` or `password_hash` in `user` object | | |
| TC-NF-002 | API docs | OpenAPI available | Low | Backend running | Open `/docs` | Interactive Swagger UI loads | | |

---

## 6. Negative / error scenarios

| TC ID | Scenario | Steps | Expected result | Actual | Pass/Fail |
|-------|----------|-------|-----------------|--------|-----------|
| TC-NEG-001 | Invalid JSON on register | Malformed body to `/auth/register` | 422 Unprocessable Entity | | |
| TC-NEG-002 | Short password on register | Password fewer than 8 characters | 422 validation error | | |
| TC-NEG-003 | Analyze without JD and without URL | Multipart only resume, empty JD fields | 400 per API rules | | |
| TC-NEG-004 | Expired or tampered JWT | Bearer token invalid | 401 | | |

---

## 7. Traceability matrix (automated ↔ manual)

| Automated test file | Related manual TC IDs |
|---------------------|------------------------|
| `tests/test_health.py` | TC-BE-001, TC-BE-002, TC-BE-003 |
| `tests/test_auth.py` | TC-BE-004 — TC-BE-007 |
| `tests/test_analyses.py` | TC-BE-008 — TC-BE-011 |
| `tests/test_scoring.py` | TC-BE-014 |
| `frontend/src/app/page.test.tsx` | TC-FE-001 (partial) |

---

## 8. Sign-off

| Role | Name | Signature | Date |
|------|------|-----------|------|
| Prepared by | | | |
| Reviewed by | | | |

---

*End of document.*
