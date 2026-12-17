# RetailPulse AI — Supermarket Growth & Leakage Command Center

Deterministic B2B retail intelligence built from the four precomputed CSV artifacts in `ml_artifacts/`. No external LLM or analytics API is used.

## Run the live demo

Open two PowerShell terminals in this repository root and run exactly one command in each:

```powershell
cd backend; python -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

```powershell
cd frontend; npm run dev
```

Then open `http://localhost:3000`. On first backend startup, `backend/retailpulse.db` is created automatically from the CSV files.

