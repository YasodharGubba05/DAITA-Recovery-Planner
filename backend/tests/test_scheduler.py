from __future__ import annotations

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_health_endpoint() -> None:
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_baseline_order_schedule() -> None:
    response = client.get("/api/order")
    assert response.status_code == 200
    body = response.json()

    assert body["order"]["order_id"] == "OR-2048"
    assert body["order"]["product"] == "Cotton T-shirts"
    assert body["order"]["quantity"] == 10000
    assert body["order"]["planned_shipment_label"] == "March 25"
    assert body["order"]["is_synthetic"] is True

    schedule = body["current_schedule"]
    assert schedule["scenario"] == "original"
    assert schedule["total_duration_days"] == 15
    assert schedule["projected_shipment_label"] == "March 25"
    assert schedule["days_late"] == 0
    assert schedule["days_recovered"] == 0
    assert schedule["estimated_overtime_cost"] == 0.0
    assert schedule["order_status"] == "On Track"
    assert len(schedule["milestones"]) == 7

    # Check sequential dependency dates
    milestones = schedule["milestones"]
    assert milestones[0]["name"] == "Fabric procurement"
    assert milestones[0]["duration_days"] == 3
    assert milestones[0]["start_date"] == "2026-03-11"
    assert milestones[0]["end_date"] == "2026-03-13"
    assert milestones[-1]["name"] == "Packing and shipment"
    assert milestones[-1]["start_date"] == "2026-03-25"
    assert milestones[-1]["end_date"] == "2026-03-25"


def test_simulate_3_day_fabric_delay() -> None:
    response = client.post(
        "/api/simulate",
        json={"fabric_delay_days": 3, "stitching_recovery_days": 0},
    )
    assert response.status_code == 200
    body = response.json()
    schedule = body["current_schedule"]

    assert schedule["scenario"] == "delayed"
    assert schedule["total_duration_days"] == 18
    assert schedule["projected_shipment_label"] == "March 28"
    assert schedule["days_late"] == 3
    assert schedule["days_recovered"] == 0
    assert schedule["status_level"] == "at_risk"
    assert "3-day fabric procurement delay" in schedule["explanation"]
    assert "March 28" in schedule["explanation"]

    milestones = schedule["milestones"]
    assert milestones[0]["duration_days"] == 6
    assert milestones[0]["end_date"] == "2026-03-16"
    assert milestones[0]["is_delayed"] is True
    for milestone in milestones[1:]:
        assert milestone["shift_days"] == 3
        assert milestone["is_delayed"] is True


def test_simulate_recovery_plan_with_custom_rate() -> None:
    response = client.post(
        "/api/simulate",
        json={
            "fabric_delay_days": 3,
            "stitching_recovery_days": 1,
            "overtime_cost_per_day": 1500,
        },
    )
    assert response.status_code == 200
    body = response.json()
    schedule = body["current_schedule"]

    assert schedule["scenario"] == "recovery"
    assert schedule["total_duration_days"] == 17
    assert schedule["projected_shipment_label"] == "March 27"
    assert schedule["days_late"] == 2
    assert schedule["days_recovered"] == 1
    assert schedule["estimated_overtime_cost"] == 1500.0
    assert schedule["status_level"] == "recovering"
    assert "recovers 1 day" in schedule["explanation"]
    assert "$1,500" in schedule["explanation"]
    assert "March 27" in schedule["explanation"]

    stitching = next(m for m in schedule["milestones"] if m["id"] == "stitching")
    assert stitching["original_duration_days"] == 5
    assert stitching["duration_days"] == 4
    assert stitching["is_recovered"] is True

    comparison = {row["key"]: row for row in body["comparison"]}
    assert comparison["original"]["shipment_label"] == "March 25"
    assert comparison["delayed"]["shipment_label"] == "March 28"
    assert comparison["recovery"]["shipment_label"] == "March 27"
    assert comparison["recovery"]["days_late"] == 2
    assert comparison["recovery"]["days_recovered"] == 1
    assert comparison["recovery"]["estimated_additional_cost"] == 1500.0
    assert comparison["recovery"]["is_active"] is True


def test_invalid_recovery_exceeding_stitching_duration_returns_422() -> None:
    response = client.post(
        "/api/simulate",
        json={"fabric_delay_days": 3, "stitching_recovery_days": 5},
    )
    assert response.status_code == 422
