# DAITA Recovery Planner

An independent proof-of-concept B2B web application inspired by garment manufacturing production delays. It demonstrates how a production manager can move beyond detecting an upstream fabric delay and evaluate a simple capacity recovery option to protect the shipment date.

> **Disclaimer:** This is an independent proof-of-concept using **synthetic sample data**. It is **not an official DAITA product** and does **not** integrate with DAITA's real systems, ERP platforms, or factory payroll systems.

---

## Tech Stack

- **Frontend:** React, TypeScript, Vite, Tailwind CSS, Lucide Icons
- **Backend:** Python 3, FastAPI, Pydantic v2, Uvicorn
- **Sample Data:** Static synthetic JSON (`backend/data/sample_order.json`)
- **Tests:** Pytest + FastAPI `TestClient`

---

## Features

- View the synthetic `OR-2048` order, production progress, shipment target, and seven-stage schedule.
- Simulate a three-day fabric procurement delay and recalculate dependent milestone dates in FastAPI.
- Apply one day of stitching overtime and compare projected shipment dates, lateness, recovered time, and illustrative cost.
- Adjust the synthetic daily overtime rate; no external AI, ERP, or factory system integrations are used.

---

## Project Structure

```text
.
├── backend/
│   ├── app/
│   │   ├── main.py          # FastAPI routes (/api/health, /api/order, /api/simulate)
│   │   ├── models.py        # Pydantic response & request schemas
│   │   └── scheduler.py     # Deterministic sequential scheduling & recovery engine
│   ├── data/
│   │   └── sample_order.json # Synthetic order OR-2048 & 7 sequential milestones
│   ├── tests/
│   │   └── test_scheduler.py # Unit & API integration tests
│   ├── pyproject.toml
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api.ts           # Typed backend API client
│   │   ├── types.ts         # TypeScript interfaces matching backend schemas
│   │   ├── App.tsx          # Dashboard layout and state orchestration
│   │   └── components/      # Sidebar, KPI cards, timeline, controls, comparison
│   ├── index.html
│   ├── package.json
│   └── vite.config.ts       # Proxies /api/* to FastAPI on port 8000
└── README.md
```

---

## Local Setup & Running

### Prerequisites

- Python 3.10 or newer
- Node.js 18 or newer and npm

### 1. Start the FastAPI Backend

```bash
cd backend
python3 -m pip install -r requirements.txt
python3 -m uvicorn app.main:app --reload --port 8000
```

Verify the backend health check:

```bash
curl http://127.0.0.1:8000/api/health
```

Run backend tests:

```bash
cd backend
python3 -m pytest tests -v
```

### 2. Start the React + Vite Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser. Vite proxies `/api` requests automatically to `http://127.0.0.1:8000`.

Build the frontend for production:

```bash
npm run build
```

FastAPI's interactive API documentation is available at [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs).

---

## API Endpoints

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Check backend availability |
| `GET` | `/api/order` | Return the baseline synthetic order schedule |
| `POST` | `/api/simulate` | Recalculate schedule for delay and recovery inputs |

`POST /api/simulate` accepts `fabric_delay_days`, `stitching_recovery_days`, and an optional `overtime_cost_per_day`.

---

## 60-Second Demo Flow

1. **Open the sample order:** Launches directly into the dashboard for synthetic order `OR-2048` (`Cotton T-shirts`, `10,000 units`, planned shipment `March 25`).
2. **View the original timeline:** Inspect the 7 sequential milestones totaling 15 days (`Fabric procurement` → `Packing and shipment`).
3. **Simulate a fabric delay:** Click **Simulate 3-Day Fabric Delay**. The backend recalculates all downstream dates, pushing shipment to `March 28` (`3 days late`) and highlighting affected milestones in red.
4. **Explore recovery:** Click **Explore Recovery Plan** to apply 1 day of stitching overtime (`5 days` → `4 days`), pulling shipment back to `March 27` (`2 days late`, `1 day recovered`).
5. **Compare outcomes:** Review the side-by-side table comparing **Original schedule**, **Delayed schedule**, and **Recovery schedule**, including illustrative overtime cost (configurable in the sidebar, defaulting to `$1,200/day`).

---

## Assumptions & Limitations

- **Synthetic Data Only:** Order `OR-2048`, milestone durations, progress offset (`Day 1`), and overtime cost rates are synthetic and illustrative.
- **Sequential Dependencies:** All 7 milestones are modeled as strict end-to-start sequential dependencies in calendar days (no parallel lines, weekend calendars, or multi-order resource contention).
- **Single Recovery Lever:** Only stitching duration reduction via overtime/capacity (`1 day` default) is modeled; cost is calculated linearly (`recovery_days × synthetic_daily_rate`) and labeled as an illustrative estimate.
- **Single-User PoC:** No authentication, persistence database, or external ERP/MES integration is included.
