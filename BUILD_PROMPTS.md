# Build prompts (staged)

Use these with your coding assistant or as a checklist while you implement the app.

## Prompt 1 — inspect repo
You are helping me build a production-style full-stack app called AI Resume Analyzer.

Read the repository and tell me:
1. what already exists
2. what is missing
3. what should be built first
4. what files/folders should be created next

Do not build everything at once. Focus only on backend foundation first.

## Prompt 2 — create backend skeleton
Now create the backend skeleton for FastAPI inside the backend folder.

I want:
- clean folder structure
- app/main.py
- app/core/config.py
- app/core/database.py
- app/models/__init__.py
- placeholder route files
- requirements.txt

Before editing, list every file you will create or edit and why.
After editing, tell me the exact commands I should run.

## Prompt 3 — PostgreSQL setup
Now help me connect PostgreSQL properly.

Create:
- environment variable loading
- SQLAlchemy Base setup
- session management
- .env.example

Also tell me:
- what database name to create locally
- what to put inside .env
- how to verify the connection works

## Prompt 4 — first models
Now create SQLAlchemy models for:
- User
- Analysis

Use UUID primary keys, timestamps, and clean relationships where needed.
Also explain what each field means.

## Prompt 5 — Alembic
Now set up Alembic for this backend.

I want:
- initialization instructions
- the exact env.py changes needed
- how to generate the first migration
- how to apply it
- how to verify the tables exist

## Prompt 6 — auth routes
Now create minimal auth support:
- register route
- login route
- password hashing
- JWT token generation
- simple Pydantic schemas

Keep it clean and beginner-friendly.

## Prompt 7 — upload and analysis route
Now create:
- resume upload route
- job description text intake
- analysis creation route
- status=pending record creation

Keep parsing logic as placeholder for now if needed.

## Prompt 8 — scoring service stub
Create a scoring service stub that returns:
- overall_score
- category scores
- matched keywords
- missing keywords
- suitability summary

Keep the logic fake/simple for now, but structure it so it can be replaced later.
