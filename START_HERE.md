# Start Here

This repository contains the backend starter, environment template, and staged prompts for building the project.

## What is included
- Project instructions
- Prompt pack for staged development
- Backend starter skeleton
- Environment example
- Simple setup guide

## Recommended workflow
1. Open the whole project folder in your editor.
2. Read `PROJECT_INSTRUCTIONS.md`.
3. Use the prompts in `BUILD_PROMPTS.md` in order.
4. Extend the backend in small steps and test after each change.
5. Run the backend locally after each small step.

## Folder structure target
AI-Resume-Analyzer/
  frontend/
  backend/

You can keep this layout under the repo root or copy files into your own folder structure.

## Run the backend

The API is a FastAPI app served with Uvicorn. Use Python 3.10 or newer.

### 1. Go to the backend folder

- If you are using this repo as-is, the skeleton lives here:

  `cd ai_resume/backend`

  If any folder name in the path contains spaces, quote it, for example: `cd "ai_resume/backend"`.

- If you copied files into a layout with a top-level `backend/` folder:

  `cd backend`

### 2. Create and activate a virtual environment

```bash
python -m venv venv
```

**Windows (PowerShell or cmd):**

```bash
venv\Scripts\activate
```

**macOS / Linux:**

```bash
source venv/bin/activate
```

### 3. Install dependencies

```bash
pip install -r requirements.txt
```

### 4. Configure environment (first time)

In the same `backend` folder, copy the example env file and edit values as needed.

**Windows (cmd):** `copy .env.example .env`

**Windows (PowerShell):** `Copy-Item .env.example .env`

**macOS / Linux:** `cp .env.example .env`

Set at least `DATABASE_URL` so it matches your local PostgreSQL database (create an empty DB if the app expects one). For LLM features, set `OPENAI_API_KEY` in `.env`. See comments inside `.env.example` for all options.

### 5. Start the server

From the `backend` folder (with the venv activated):

```bash
uvicorn app.main:app --reload
```

The API listens on **http://127.0.0.1:8000** by default. `--reload` restarts the process when you change code.

### 6. Verify it is running

Open in a browser:

- http://127.0.0.1:8000/
- http://127.0.0.1:8000/docs

If both load, the backend skeleton is running correctly.

## Frontend (from repo root)

```bash
cd frontend
npm install
npm run dev
```

To clear the Next.js build cache if needed:

```bash
cd frontend
# PowerShell
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
# macOS / Linux
# rm -rf .next
```
