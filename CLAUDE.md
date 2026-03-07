# LabTrack — Project Notes & Debugging Guide

## Project Overview
Lab Reagent Inventory API built with FastAPI + Google Sheets as the database.

- **Backend:** FastAPI (`main.py`) running via `uvicorn`
- **Sheets interface:** `sheets.py` using `gspread` + Google Service Account
- **Local server:** `http://127.0.0.1:8000`
- **API docs:** `http://127.0.0.1:8000/docs`
- **Dashboard:** `http://127.0.0.1:8000/dashboard`

---

## Configuration Files

### `.env`
```
SPREADSHEET_ID=1xorAPoWd81bUE2yeJN4QsEhpEoUZ5yvdGIm2h9MHbkQ
CREDENTIALS_FILE=credentials.json
```

### `credentials.json`
- Google Service Account key file (JSON format)
- Must be placed in the same folder as `main.py` and `sheets.py`
- **Never commit this file to GitHub** (it's in `.gitignore`)
- Service account email: `lab-inventory-v3@jovial-engine-182800.iam.gserviceaccount.com`

---

## Running the Server

```bash
cd C:\Users\zhuan\Documents\labtrack
uvicorn main:app --reload
```

---

## Google Sheets Connection — Debugging Procedure

### Step 1: Quick connection test
Run this first to isolate whether the issue is the server or the Sheets connection:

```bash
cd C:\Users\zhuan\Documents\labtrack
python -c "import sheets; print(sheets.get_all_items())"
```

- ✅ If it prints inventory data — Sheets connection is working, issue is elsewhere
- ❌ If it throws an error — follow the checklist below

---

### Step 2: Error Checklist

#### `FileNotFoundError: credentials.json`
- `credentials.json` is missing from the project folder
- **Fix:** Download a new key from Google Cloud:
  1. Go to [console.cloud.google.com](https://console.cloud.google.com)
  2. IAM & Admin → Service Accounts → `lab-inventory-v3`
  3. Keys tab → Add Key → Create new key → JSON
  4. Rename downloaded file to `credentials.json`
  5. Move to `C:\Users\zhuan\Documents\labtrack\`

#### `gspread.exceptions.SpreadsheetNotFound`
- The Google Sheet hasn't been shared with the service account
- **Fix:** Open the Google Sheet → Share → add:
  ```
  lab-inventory-v3@jovial-engine-182800.iam.gserviceaccount.com
  ```
  Set role to **Editor** → Send

#### `google.auth.exceptions.TransportError` or `403 Forbidden`
- Google Sheets API or Google Drive API is not enabled
- **Fix:** Go to [console.cloud.google.com/apis/library](https://console.cloud.google.com/apis/library)
  - Search **"Google Sheets API"** → Enable
  - Search **"Google Drive API"** → Enable
  - Both must show ✅ **API Enabled**

#### `500 Internal Server Error` on `/inventory`
- Server is running but Sheets call is failing
- **Fix:** Run the Step 1 test above to see the real error, then follow the checklist

#### `SPREADSHEET_ID is None` or wrong Sheet ID
- `.env` file is missing or has wrong value
- **Fix:** Check `.env` exists in the project folder and contains:
  ```
  SPREADSHEET_ID=1xorAPoWd81bUE2yeJN4QsEhpEoUZ5yvdGIm2h9MHbkQ
  CREDENTIALS_FILE=credentials.json
  ```

---

### Step 3: Verify all prerequisites are met

| Requirement | How to check |
|---|---|
| `credentials.json` exists in project folder | Check `C:\Users\zhuan\Documents\labtrack\` in File Explorer |
| `.env` has correct `SPREADSHEET_ID` | Open `.env` in Notepad |
| Google Sheet shared with service account | Open Sheet → Share → check email is listed |
| Google Sheets API enabled | [console.cloud.google.com/apis/library](https://console.cloud.google.com/apis/library) |
| Google Drive API enabled | Same page as above |
| Python packages installed | Run `pip install fastapi uvicorn gspread google-auth python-dotenv` |

---

## Google Cloud Project Details
- **Project:** jovial-engine-182800
- **Service Account:** `lab-inventory-v3@jovial-engine-182800.iam.gserviceaccount.com`
- **APIs needed:** Google Sheets API, Google Drive API

---

## GitHub — Files NOT to Push

These files must never be committed to GitHub:

| File | Reason |
|---|---|
| `credentials.json` | Contains Google service account private key — never share! |
| `.env` | Contains Sheet ID and secrets |
| `__pycache__/` | Auto-generated Python cache, not needed |

Make sure `.gitignore` contains these lines **before** pushing:
```
.env
credentials.json
__pycache__/
*.pyc
```

These files are **safe to push:**
- `main.py`, `sheets.py`, `auth.py`, `models.py`, `alerts.py`, `importer.py`, `inbound.py`
- `requirements.txt`, `render.yaml`, `runtime.txt`
- `static/` folder
- `CLAUDE.md`, `README.md`
- `.env.example` (example only, no real secrets)

---

## GitHub — Push to Existing Repo (Option A — Force Overwrite)

Use this when you already have a `labtrack` repo and want to overwrite it:

```bash
cd C:\Users\zhuan\Documents\labtrack
git init
git add .
git commit -m "Initial LabTrack deploy"
git branch -M main
git remote add origin https://github.com/johnwan12/labtrack.git
git push -u origin main --force
```

> ⚠️ `--force` overwrites everything in the existing repo with your current local files.

---

## Render Deployment (Cloud)

### Step 1 — Sign up
- Go to [render.com](https://render.com) → sign up with **GitHub** (links accounts automatically)
- Select the **Hobby plan ($0)** — don't upgrade to Professional

### Step 2 — Push code to GitHub
See the GitHub section above.

### Step 3 — Create a Web Service on Render
1. Go to [dashboard.render.com](https://dashboard.render.com)
2. Click **"New +" → "Web Service"**
3. Connect GitHub → select the `labtrack` repo
4. Fill in settings:
   - **Name:** `labtrack`
   - **Runtime:** `Python`
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn main:app --host 0.0.0.0 --port 10000`

### Step 4 — Add environment variables
In Render dashboard → your service → **Environment** tab:

| Key | Value |
|---|---|
| `SPREADSHEET_ID` | `1xorAPoWd81bUE2yeJN4QsEhpEoUZ5yvdGIm2h9MHbkQ` |
| `GOOGLE_CREDENTIALS_JSON` | Paste entire contents of `credentials.json` |

To get contents of `credentials.json`:
```bash
type C:\Users\zhuan\Documents\labtrack\credentials.json
```

### Step 5 — Create `requirements.txt` (if missing)
```bash
cd C:\Users\zhuan\Documents\labtrack
pip freeze > requirements.txt
git add requirements.txt
git commit -m "Add requirements.txt"
git push
```

### Step 6 — Deploy
- Click **"Create Web Service"** → Render builds and deploys (~2-3 minutes)
- Live URL will be: `https://labtrack.onrender.com`

### Step 7 — Test live URLs
- **API docs:** `https://labtrack.onrender.com/docs`
- **Dashboard:** `https://labtrack.onrender.com/dashboard`

### ⚠️ Important notes
- Free tier **spins down after 15 min** of inactivity — first load may take ~30 seconds
- Upgrade to paid ($7/month) to keep it always on
- Never push `credentials.json` or `.env` to GitHub

---

## Key Files
| File | Purpose |
|---|---|
| `main.py` | FastAPI app, all routes |
| `sheets.py` | Google Sheets read/write interface |
| `auth.py` | JWT authentication |
| `models.py` | Pydantic data models |
| `alerts.py` | Low stock & expiry alerts |
| `inbound.py` | Photo OCR for reagent labels |
| `importer.py` | Batch Excel import |
| `.env` | Environment variables (Sheet ID, credentials path) |
| `credentials.json` | Google Service Account key — keep private! |
