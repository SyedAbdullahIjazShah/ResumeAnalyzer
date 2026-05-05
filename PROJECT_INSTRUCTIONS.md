# Project Instructions

We are building a full-stack web app called **AI Resume Analyzer**.

## Locked Stack
- Frontend: Next.js + Tailwind CSS
- Backend: FastAPI
- Database: PostgreSQL
- ORM: SQLAlchemy
- Migrations: Alembic

## Core Product Goal
The app should allow users to:
- upload a resume
- provide a job description via text, file, and link later
- parse both documents
- extract structured information
- compute an explainable weighted match score
- show matched skills, missing skills, and gaps
- generate ATS-aware recommendations
- generate a tailored resume preview without fabricating information
- generate roadmap and interview prep
- export a report

## Product Scope from SRS
- Resume upload: PDF, DOCX, TXT
- Job description input: text or file first; link and OCR can be added later
- Parsing: skills, tools, job titles, companies, dates, degrees, certifications
- Scoring: overall score and category-wise scores
- Recommendations: ATS + human-readable suggestions
- Tailoring: summary, skills, experience bullets, project descriptions
- Roadmap: timeline-aware learning plan
- Interview prep: technical, behavioral, resume-based
- Reports: PDF/DOCX/JSON optional
- Optional: auth, history, admin settings

## Non-Negotiable Rules
- Do not fabricate skills, achievements, certifications, or experience.
- Keep code modular and production-style.
- Do not dump business logic into one file.
- Prefer small, safe changes over giant rewrites.
- Use environment variables for secrets and database URLs.
- When making changes, list the files you will edit first.
- Explain why each file is needed.
- Preserve working code unless a clear refactor is necessary.

## Current Priority
1. Backend foundation
2. PostgreSQL connection
3. SQLAlchemy models
4. Alembic migrations
5. Auth and upload routes
6. Analysis pipeline
7. Frontend pages

## Architecture Notes
- Frontend should talk only to backend APIs.
- Backend should own parsing, scoring, tailoring, roadmap, and export logic.
- PostgreSQL stores users, analyses, parsed content, scores, recommendations, reports.
- Uploaded files should be stored separately from structured database data.

## First Build Order
1. Create backend structure
2. Set up config and database connection
3. Create User and Analysis models
4. Prepare Alembic
5. Create minimal auth routes
6. Create upload + analysis creation route
7. Return dummy analysis response first
8. Replace dummy logic with real parsing and scoring later
