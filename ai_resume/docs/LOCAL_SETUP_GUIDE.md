# Local Setup Guide

## 1. Open the project
Open the whole project folder in your editor, not only the backend.

## 2. Create PostgreSQL database
Create a database named:
resume_analyzer

## 3. Backend setup
cd backend
python -m venv venv

### Windows
venv\Scripts\activate

### Mac/Linux
source venv/bin/activate

pip install -r requirements.txt

## 4. Create .env
Copy `.env.example` to `.env` and update DATABASE_URL.

## 5. Run backend
uvicorn app.main:app --reload

## 6. Check success
Visit:
- http://127.0.0.1:8000/
- http://127.0.0.1:8000/health
- http://127.0.0.1:8000/docs

## 7. Next step
Use the Alembic section in `BUILD_PROMPTS.md`.
