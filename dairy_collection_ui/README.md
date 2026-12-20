# AMCS Dairy — Automatic Milk Collection Software (Hindi / Gujarati / English)

Full-stack web application inspired by Automatic Milk Collection Software (AMCS), built with:
- **Frontend**: Node.js + React + TypeScript + Vite (deployed to **Azure Static Web Apps**)
- **Backend**: Python + FastAPI + SQLAlchemy + Uvicorn (deployed to **Azure VM**)
- **Database**: PostgreSQL (deployed to **Azure Database for PostgreSQL Flexible Server PaaS**)

---

## Key Features
- **Trilingual UI (English / हिंदी / ગુજરાતી)** with instant language switching and printable thermal/A5 milk collection slips.
- **Milk Collection Entry**: Morning/Evening shifts, Cow/Buffalo/Mix milk types, Farmer Code lookup, Weighing Scale & Milk Analyzer auto-read simulation, CLR-to-SNF conversion, and live rate calculation.
- **Rate Chart Management**: Two-axis (FAT + SNF), FAT-point, and Matrix Grid pricing modes with live rate matrix preview.
- **Farmer Master**: Member registration, bank details (Account/IFSC), search, and soft-delete protection.
- **Local Sales & Billing**: Daily counter sales (paid/credit), 10/15-day billing cycle summaries, advances, cattle feed deductions, and payouts.
- **Reports & Settings**: Period purchase-vs-sales reports with CSV export and society/hardware settings.

---

## Local Development

### 1. Backend (Python)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
*(By default, if `DATABASE_URL` is not set in `.env`, it uses a local SQLite file `amcs_local.db` and seeds sample farmers/collections automatically. To use PostgreSQL locally, copy `.env.example` to `.env` and set `DATABASE_URL`.)*

### 2. Frontend (Node.js)
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

---

## Azure Deployment Guide

### 1. Database: Azure Database for PostgreSQL Flexible Server (PaaS)
1. Create an **Azure Database for PostgreSQL Flexible Server** in Azure Portal.
2. Create a database named `amcs_dairy`.
3. Under **Networking**, allow access from your **Azure VM's public/private IP**.
4. Apply `database/schema.sql` (or let FastAPI auto-create tables on startup):
   ```bash
   psql "host=<server>.postgres.database.azure.com port=5432 dbname=amcs_dairy user=<admin> sslmode=require" -f database/schema.sql
   ```

### 2. Backend: Azure VM (Ubuntu + Nginx + Systemd)
1. Provision an Ubuntu 22.04/24.04 Azure VM and open ports **80** and **443** in the Network Security Group (NSG).
2. Copy `backend/` and `deploy/` to `/opt/amcs-dairy/` on the VM.
3. Create `/opt/amcs-dairy/backend/.env` from `.env.example`:
   ```env
   DATABASE_URL=postgresql+psycopg://<user>:<password>@<server>.postgres.database.azure.com:5432/amcs_dairy?sslmode=require
   CORS_ORIGINS=https://<your-static-web-app>.azurestaticapps.net
   APP_ENV=production
   ```
4. Run `bash /opt/amcs-dairy/deploy/setup_vm.sh`.
5. Point a domain (e.g., `api.yourdomain.com`) to the VM's public IP and enable HTTPS:
   ```bash
   sudo certbot --nginx -d api.yourdomain.com
   ```

### 3. Frontend: Azure Static Web Apps
1. Create an **Azure Static Web App** in Azure Portal (or deploy via GitHub Actions using `.github/workflows/azure-static-web-apps.yml`).
2. Add GitHub repository secrets:
   - `AZURE_STATIC_WEB_APPS_API_TOKEN`
   - `VITE_API_BASE_URL` (e.g. `https://api.yourdomain.com`)
3. Or build manually and deploy with SWA CLI:
   ```bash
   cd frontend
   VITE_API_BASE_URL=https://api.yourdomain.com npm run build
   npx @azure/static-web-apps-cli deploy ./dist --deployment-token <YOUR_TOKEN>
   ```
