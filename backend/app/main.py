from __future__ import annotations

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .models import PlannerResponse, SimulationRequest
from .scheduler import build_planner_response

app = FastAPI(
    title="DAITA Recovery Planner API",
    description=(
        "Independent proof-of-concept backend for garment manufacturing delay "
        "simulation and recovery planning using synthetic order data."
    ),
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health_check() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/order", response_model=PlannerResponse)
def get_baseline_order() -> PlannerResponse:
    """Return the synthetic garment order on its baseline production schedule."""
    return build_planner_response()


@app.post("/api/simulate", response_model=PlannerResponse)
def simulate_schedule(payload: SimulationRequest) -> PlannerResponse:
    """Recalculate milestone dates, delay impact, and recovery options."""
    try:
        return build_planner_response(
            fabric_delay_days=payload.fabric_delay_days,
            stitching_recovery_days=payload.stitching_recovery_days,
            overtime_cost_per_day=payload.overtime_cost_per_day,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
