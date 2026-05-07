# Submission package — AI Resume Analyzer

This folder contains materials for institutional submission: **test case documentation** and instructions for **GitHub** and **PDF** export.

## 1. GitHub repository link

**Replace the placeholder below** with your public (or invited-access) repository URL after you push this project:

| Item | Your value |
|------|------------|
| **Repository URL** | `https://github.com/<YOUR_USERNAME>/<YOUR_REPO_NAME>` |
| **Branch** (if not `main`) | e.g. `main` |

**Before submitting**

- Push both `frontend/` and `ai_resume/backend/` (do **not** commit `venv/`, `.env`, `node_modules/`, `.next/`, or `uploads/` if they contain secrets or large binaries).
- Add a root `README.md` with setup steps (or link to `ai_resume/docs/LOCAL_SETUP_GUIDE.md`).
- Confirm `.gitignore` excludes secrets and build artifacts.

## 2. Test cases → PDF (required format)

Your assessor asked for **PDF**. This repo provides:

| File | Purpose |
|------|--------|
| **`TEST_CASES_DOCUMENT.pdf`** | Ready-to-submit PDF (regenerate after you edit the HTML/MD if you change test cases). |
| **`TEST_CASES_DOCUMENT.html`** | Open in **Google Chrome** or **Microsoft Edge** → **Ctrl+P** → **Destination: Save as PDF** → Save as `TEST_CASES_DOCUMENT.pdf`. |
| **`TEST_CASES_DOCUMENT.md`** | Editable source (same content as the HTML). |

**Regenerate PDF from HTML (Chrome installed, PowerShell):**

```powershell
$html = "c:\Users\Dell i7\Desktop\ResumeAnalyzer\submission\TEST_CASES_DOCUMENT.html"
$pdf  = "c:\Users\Dell i7\Desktop\ResumeAnalyzer\submission\TEST_CASES_DOCUMENT.pdf"
$uri  = ([System.Uri]$html).AbsoluteUri
& "$env:ProgramFiles\Google\Chrome\Application\chrome.exe" --headless --disable-gpu --no-pdf-header-footer --print-to-pdf="$pdf" $uri
```

**Recommended PDF settings**

- Layout: Portrait (or Landscape if tables wrap badly on your printer preset).
- Margins: Default.
- Enable **Background graphics** (optional) so table headers keep shading.

If your institution requires their **exact sample template**, copy the test case rows from `TEST_CASES_DOCUMENT.md` into their Word/PDF template and re-export as PDF.

## 3. Files in this folder

- `TEST_CASES_DOCUMENT.pdf` — **submit this** (or your institution’s template filled from the MD file).
- `TEST_CASES_DOCUMENT.html` — printable test specification (use for PDF).
- `TEST_CASES_DOCUMENT.md` — Markdown mirror for Git/version control.
- `GITHUB_LINK_TEMPLATE.txt` — steps and placeholder for your repository URL.
- `SUBMISSION_README.md` — this file.

## 4. Traceability to automated tests

Manual test IDs in the document map to:

- **Backend:** `ai_resume/backend/tests/` (pytest).
- **Frontend:** `frontend/src/app/page.test.tsx` (Vitest).

Run automated suite:

```powershell
# Backend (PostgreSQL must match DATABASE_URL)
cd ai_resume\backend
.\venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
pytest -v

# Frontend
cd frontend
npm run test:run
```

---

**Project:** AI Resume Analyzer (FastAPI + Next.js + PostgreSQL)
