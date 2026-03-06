# 🧪 LabTrack — Reagent Inventory

Lab inventory management system with Google Sheets backend, JWT auth, usage tracking, barcode lookup, and batch Excel import.

**Stack:** FastAPI · Google Sheets · JWT Auth · Uvicorn

---

## 🚀 Deploy to Render (Free)

### Step 1 — Google Sheets setup

1. Create a new Google Sheet with two tabs: **`Inventory`** and **`UsageLog`**
2. In the `Inventory` tab, add these exact headers in row 1:
   ```
   id | name | cas_number | supplier | location | quantity | unit | expiration_date | low_stock_threshold | barcode
   ```
3. Note your **Spreadsheet ID** from the URL:
   `https://docs.google.com/spreadsheets/d/SPREADSHEET_ID/edit`

### Step 2 — Google Service Account

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a project (or select existing)
3. Enable **Google Sheets API** and **Google Drive API**
4. Go to **IAM & Admin → Service Accounts → Create Service Account**
5. Name it `labtrack`, click through, then **Create Key → JSON** — download it
6. Open your Google Sheet → **Share** → paste the service account email (ends in `@...iam.gserviceaccount.com`) → give **Editor** access

### Step 3 — Push to GitHub

```bash
git init
git add .
git commit -m "Initial LabTrack deploy"
# Create a repo on github.com, then:
git remote add origin https://github.com/YOUR_USERNAME/labtrack.git
git push -u origin main
```

> ⚠️ Make sure `.gitignore` is in place — **never commit `credentials.json` or `.env`**

### Step 4 — Deploy on Render

1. Go to [render.com](https://render.com) → Sign up free
2. **New → Web Service** → Connect your GitHub repo
3. Render auto-detects Python. Confirm these settings:
   - **Build Command:** `pip install -r requirements.txt`
   - **Start Command:** `uvicorn main:app --host 0.0.0.0 --port $PORT`
   - **Instance Type:** Free
4. Go to **Environment** tab and add these variables:

| Variable | Value |
|---|---|
| `SPREADSHEET_ID` | Your Sheet ID from the URL |
| `GOOGLE_CREDENTIALS_JSON` | Paste the **entire contents** of your downloaded JSON key file |
| `AUTH_SECRET_KEY` | Run `python -c "import secrets; print(secrets.token_hex(32))"` |
| `ADMIN_USERNAME` | `admin` (or your choice) |
| `ADMIN_PASSWORD` | A strong password |
| `USER_USERNAME` | `user` (or your choice) |
| `USER_PASSWORD` | A strong password |

5. Click **Deploy**. Done! Your app will be live at `https://labtrack.onrender.com/dashboard`

---

## 💻 Local Development

```bash
# 1. Clone and install
pip install -r requirements.txt

# 2. Set up environment
cp .env.example .env
# Edit .env with your values, place credentials.json in this folder

# 3. Run
uvicorn main:app --reload

# App:  http://localhost:8000/dashboard
# Docs: http://localhost:8000/docs
```

---

## 📁 Project Structure

```
labtrack/
├── main.py          # FastAPI app & all routes
├── sheets.py        # Google Sheets read/write
├── auth.py          # JWT authentication
├── models.py        # Pydantic data models
├── alerts.py        # Low stock & expiry alerts
├── importer.py      # Batch Excel import
├── inbound.py       # Photo OCR (stub)
├── static/
│   └── index.html   # Frontend dashboard
├── requirements.txt
├── render.yaml      # Render deployment config
└── .env.example     # Environment variable template
```

---

## 🔑 Default Roles

| Role | Permissions |
|---|---|
| `admin` | Full CRUD, delete, import, send alerts |
| `user` | Read inventory, log usage, search, alerts view |

---

## ⚠️ Render Free Tier Notes

- **Spins down after 15 min inactivity** — first request after idle takes ~30 seconds to wake up
- **No persistent disk** — uploaded Excel files are processed in memory and discarded (data goes to Google Sheets, which is permanent)
- **750 free hours/month** — enough for one always-on service

---

## 📧 Email Alerts (Optional)

To enable daily low-stock / expiry emails, add to Render environment:

| Variable | Value |
|---|---|
| `ALERT_EMAIL_FROM` | Gmail address to send from |
| `ALERT_EMAIL_PASSWORD` | Gmail **App Password** (not your login password) |
| `ALERT_EMAIL_TO` | Recipient email |

Use Render's **Cron Jobs** (free) to call `POST /alerts/send` daily at 08:00.
