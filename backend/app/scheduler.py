from __future__ import annotations

import json
from datetime import date, timedelta
from functools import lru_cache
from pathlib import Path
from typing import Any

from .models import (
    ComparisonRow,
    OrderMetadata,
    OrderStatusLevel,
    PlannerResponse,
    RecoveryConfig,
    ScenarioType,
    ScheduleSummary,
    ScheduledMilestone,
)

DATA_PATH = Path(__file__).resolve().parent.parent / "data" / "sample_order.json"


def format_short_date(value: date) -> str:
    """Format date as 'March 25' in a cross-platform way."""
    return f"{value.strftime('%B')} {value.day}"


@lru_cache(maxsize=1)
def load_sample_order_data() -> dict[str, Any]:
    with DATA_PATH.open("r", encoding="utf-8") as handle:
        return json.load(handle)


def _compute_milestone_dates(
    raw_milestones: list[dict[str, Any]],
    order_start: date,
    fabric_delay_days: int,
    stitching_recovery_days: int,
    delay_target_id: str,
    recovery_target_id: str,
) -> list[dict[str, Any]]:
    """Compute sequential start/end dates for all milestones."""
    results: list[dict[str, Any]] = []
    cursor_date = order_start
    offset_days = 0

    for item in raw_milestones:
        base_duration = int(item["duration_days"])
        duration = base_duration

        if item["id"] == delay_target_id:
            duration += fabric_delay_days
        if item["id"] == recovery_target_id:
            duration -= stitching_recovery_days
            if duration < 1:
                raise ValueError(
                    f"Recovery of {stitching_recovery_days} day(s) exceeds minimum 1-day duration for {item['name']}."
                )

        start_date = cursor_date
        end_date = start_date + timedelta(days=duration - 1)
        results.append(
            {
                "raw": item,
                "duration_days": duration,
                "start_date": start_date,
                "end_date": end_date,
                "start_offset_days": offset_days,
            }
        )
        cursor_date = end_date + timedelta(days=1)
        offset_days += duration

    return results


def _build_explanation(
    *,
    fabric_delay_days: int,
    stitching_recovery_days: int,
    total_milestones: int,
    total_duration_days: int,
    downstream_shifted_count: int,
    planned_shipment_label: str,
    projected_shipment_label: str,
    days_late: int,
    days_recovered: int,
    original_stitching_days: int,
    new_stitching_days: int,
    estimated_overtime_cost: float,
) -> str:
    if fabric_delay_days == 0 and stitching_recovery_days == 0:
        return (
            f"All {total_milestones} sequential milestones are on their baseline schedule "
            f"totaling {total_duration_days} days, keeping projected shipment on target for {projected_shipment_label}."
        )

    if fabric_delay_days > 0 and stitching_recovery_days == 0:
        day_word = "day" if fabric_delay_days == 1 else "days"
        late_word = "day" if days_late == 1 else "days"
        return (
            f"The {fabric_delay_days}-day fabric procurement delay extends total lead time to "
            f"{total_duration_days} days and shifts all {downstream_shifted_count} downstream dependent milestones "
            f"by {fabric_delay_days} {day_word}, moving projected shipment from {planned_shipment_label} to "
            f"{projected_shipment_label} ({days_late} {late_word} late)."
        )

    if fabric_delay_days > 0 and stitching_recovery_days > 0:
        delay_word = "day" if fabric_delay_days == 1 else "days"
        ot_word = "day" if stitching_recovery_days == 1 else "days"
        rec_word = "day" if days_recovered == 1 else "days"
        cost_str = f"${estimated_overtime_cost:,.0f}"
        if days_late > 0:
            late_word = "day" if days_late == 1 else "days"
            return (
                f"The {fabric_delay_days}-day fabric delay shifts dependent milestones by {fabric_delay_days} {delay_word}. "
                f"Adding {stitching_recovery_days} {ot_word} of stitching overtime reduces stitching from "
                f"{original_stitching_days} to {new_stitching_days} days and recovers {days_recovered} {rec_word} "
                f"(illustrative cost: {cost_str}), moving projected shipment to {projected_shipment_label}, "
                f"which remains {days_late} {late_word} behind the {planned_shipment_label} target."
            )
        return (
            f"The {fabric_delay_days}-day fabric delay shifts dependent milestones by {fabric_delay_days} {delay_word}. "
            f"Adding {stitching_recovery_days} {ot_word} of stitching overtime reduces stitching from "
            f"{original_stitching_days} to {new_stitching_days} days and recovers the full {days_recovered} {rec_word} "
            f"(illustrative cost: {cost_str}), restoring the {planned_shipment_label} shipment target."
        )

    ot_word = "day" if stitching_recovery_days == 1 else "days"
    rec_word = "day" if days_recovered == 1 else "days"
    cost_str = f"${estimated_overtime_cost:,.0f}"
    return (
        f"Adding {stitching_recovery_days} {ot_word} of stitching overtime reduces stitching from "
        f"{original_stitching_days} to {new_stitching_days} days and accelerates projected shipment by "
        f"{days_recovered} {rec_word} to {projected_shipment_label} (illustrative cost: {cost_str})."
    )


def compute_schedule(
    data: dict[str, Any],
    *,
    fabric_delay_days: int = 0,
    stitching_recovery_days: int = 0,
    overtime_cost_per_day: float | None = None,
) -> ScheduleSummary:
    order_start = date.fromisoformat(data["start_date"])
    planned_shipment = date.fromisoformat(data["planned_shipment_date"])
    planned_label = format_short_date(planned_shipment)
    raw_milestones = data["milestones"]
    delay_target_id = data["delay_config"]["target_milestone_id"]
    recovery_target_id = data["recovery_config"]["target_milestone_id"]

    rate = (
        float(overtime_cost_per_day)
        if overtime_cost_per_day is not None
        else float(data["recovery_config"]["default_overtime_cost_per_day"])
    )

    baseline_calc = _compute_milestone_dates(
        raw_milestones,
        order_start,
        fabric_delay_days=0,
        stitching_recovery_days=0,
        delay_target_id=delay_target_id,
        recovery_target_id=recovery_target_id,
    )
    current_calc = _compute_milestone_dates(
        raw_milestones,
        order_start,
        fabric_delay_days=fabric_delay_days,
        stitching_recovery_days=stitching_recovery_days,
        delay_target_id=delay_target_id,
        recovery_target_id=recovery_target_id,
    )

    delayed_only_calc = _compute_milestone_dates(
        raw_milestones,
        order_start,
        fabric_delay_days=fabric_delay_days,
        stitching_recovery_days=0,
        delay_target_id=delay_target_id,
        recovery_target_id=recovery_target_id,
    )

    scheduled_milestones: list[ScheduledMilestone] = []
    downstream_shifted_count = 0
    original_stitching_days = 0
    new_stitching_days = 0

    for base_entry, curr_entry in zip(baseline_calc, current_calc):
        raw = curr_entry["raw"]
        shift_days = (curr_entry["end_date"] - base_entry["end_date"]).days
        duration_delta = curr_entry["duration_days"] - base_entry["duration_days"]

        if raw["id"] == recovery_target_id:
            original_stitching_days = base_entry["duration_days"]
            new_stitching_days = curr_entry["duration_days"]

        if raw["id"] != delay_target_id and shift_days > 0:
            downstream_shifted_count += 1

        is_delayed = shift_days > 0 or (raw["id"] == delay_target_id and fabric_delay_days > 0)
        is_recovered = raw["id"] == recovery_target_id and stitching_recovery_days > 0

        scheduled_milestones.append(
            ScheduledMilestone(
                id=raw["id"],
                sequence=int(raw["sequence"]),
                name=raw["name"],
                department=raw["department"],
                status=raw["status"],
                original_duration_days=base_entry["duration_days"],
                duration_days=curr_entry["duration_days"],
                original_start_date=base_entry["start_date"].isoformat(),
                original_end_date=base_entry["end_date"].isoformat(),
                start_date=curr_entry["start_date"].isoformat(),
                end_date=curr_entry["end_date"].isoformat(),
                start_offset_days=curr_entry["start_offset_days"],
                original_start_offset_days=base_entry["start_offset_days"],
                shift_days=shift_days,
                duration_delta_days=duration_delta,
                is_delayed=is_delayed,
                is_recovered=is_recovered,
            )
        )

    projected_shipment = current_calc[-1]["end_date"]
    delayed_only_shipment = delayed_only_calc[-1]["end_date"]
    projected_label = format_short_date(projected_shipment)

    total_duration_days = sum(item.duration_days for item in scheduled_milestones)
    elapsed_days = int(data.get("elapsed_days", 0))
    completed_milestones = sum(1 for item in scheduled_milestones if item.status == "completed")
    progress_percent = round((elapsed_days / total_duration_days) * 100) if total_duration_days > 0 else 0

    days_late = max(0, (projected_shipment - planned_shipment).days)
    days_recovered = max(0, (delayed_only_shipment - projected_shipment).days)
    estimated_overtime_cost = round(stitching_recovery_days * rate, 2)

    if stitching_recovery_days > 0:
        scenario: ScenarioType = "recovery"
    elif fabric_delay_days > 0:
        scenario = "delayed"
    else:
        scenario = "original"

    if days_late == 0 and fabric_delay_days == 0:
        order_status = "On Track"
        status_level: OrderStatusLevel = "on_track"
    elif days_late == 0 and stitching_recovery_days > 0:
        order_status = "Recovered — On Target"
        status_level = "on_track"
    elif scenario == "recovery":
        day_word = "Day" if days_late == 1 else "Days"
        order_status = f"Recovery Planned — {days_late} {day_word} Late"
        status_level = "recovering"
    else:
        day_word = "Day" if days_late == 1 else "Days"
        order_status = f"Delayed — {days_late} {day_word} Late"
        status_level = "at_risk"

    explanation = _build_explanation(
        fabric_delay_days=fabric_delay_days,
        stitching_recovery_days=stitching_recovery_days,
        total_milestones=len(scheduled_milestones),
        total_duration_days=total_duration_days,
        downstream_shifted_count=downstream_shifted_count,
        planned_shipment_label=planned_label,
        projected_shipment_label=projected_label,
        days_late=days_late,
        days_recovered=days_recovered,
        original_stitching_days=original_stitching_days,
        new_stitching_days=new_stitching_days,
        estimated_overtime_cost=estimated_overtime_cost,
    )

    return ScheduleSummary(
        scenario=scenario,
        fabric_delay_days=fabric_delay_days,
        stitching_recovery_days=stitching_recovery_days,
        overtime_cost_per_day=rate,
        planned_shipment_date=planned_shipment.isoformat(),
        planned_shipment_label=planned_label,
        projected_shipment_date=projected_shipment.isoformat(),
        projected_shipment_label=projected_label,
        total_duration_days=total_duration_days,
        elapsed_days=elapsed_days,
        completed_milestones=completed_milestones,
        total_milestones=len(scheduled_milestones),
        progress_percent=progress_percent,
        days_late=days_late,
        days_recovered=days_recovered,
        estimated_overtime_cost=estimated_overtime_cost,
        order_status=order_status,
        status_level=status_level,
        explanation=explanation,
        milestones=scheduled_milestones,
    )


def build_planner_response(
    *,
    fabric_delay_days: int = 0,
    stitching_recovery_days: int = 0,
    overtime_cost_per_day: float | None = None,
) -> PlannerResponse:
    data = load_sample_order_data()
    planned_shipment = date.fromisoformat(data["planned_shipment_date"])

    current_schedule = compute_schedule(
        data,
        fabric_delay_days=fabric_delay_days,
        stitching_recovery_days=stitching_recovery_days,
        overtime_cost_per_day=overtime_cost_per_day,
    )

    default_delay = int(data["delay_config"]["default_delay_days"])
    default_recovery = int(data["recovery_config"]["default_recovery_days"])

    ref_delay = fabric_delay_days if fabric_delay_days > 0 else default_delay
    ref_recovery = stitching_recovery_days if stitching_recovery_days > 0 else default_recovery

    original_summary = compute_schedule(
        data,
        fabric_delay_days=0,
        stitching_recovery_days=0,
        overtime_cost_per_day=overtime_cost_per_day,
    )
    delayed_summary = compute_schedule(
        data,
        fabric_delay_days=ref_delay,
        stitching_recovery_days=0,
        overtime_cost_per_day=overtime_cost_per_day,
    )
    recovery_summary = compute_schedule(
        data,
        fabric_delay_days=ref_delay,
        stitching_recovery_days=ref_recovery,
        overtime_cost_per_day=overtime_cost_per_day,
    )

    comparison = [
        ComparisonRow(
            key="original",
            label="Original schedule",
            shipment_date=original_summary.projected_shipment_date,
            shipment_label=original_summary.projected_shipment_label,
            total_duration_days=original_summary.total_duration_days,
            days_late=original_summary.days_late,
            days_recovered=original_summary.days_recovered,
            estimated_additional_cost=original_summary.estimated_overtime_cost,
            cost_label="$0",
            is_active=current_schedule.scenario == "original",
        ),
        ComparisonRow(
            key="delayed",
            label="Delayed schedule",
            shipment_date=delayed_summary.projected_shipment_date,
            shipment_label=delayed_summary.projected_shipment_label,
            total_duration_days=delayed_summary.total_duration_days,
            days_late=delayed_summary.days_late,
            days_recovered=delayed_summary.days_recovered,
            estimated_additional_cost=delayed_summary.estimated_overtime_cost,
            cost_label="$0",
            is_active=current_schedule.scenario == "delayed",
        ),
        ComparisonRow(
            key="recovery",
            label="Recovery schedule",
            shipment_date=recovery_summary.projected_shipment_date,
            shipment_label=recovery_summary.projected_shipment_label,
            total_duration_days=recovery_summary.total_duration_days,
            days_late=recovery_summary.days_late,
            days_recovered=recovery_summary.days_recovered,
            estimated_additional_cost=recovery_summary.estimated_overtime_cost,
            cost_label=f"${recovery_summary.estimated_overtime_cost:,.0f} (est.)",
            is_active=current_schedule.scenario == "recovery",
        ),
    ]

    order_meta = OrderMetadata(
        order_id=data["order_id"],
        product=data["product"],
        quantity=int(data["quantity"]),
        unit=data["unit"],
        start_date=data["start_date"],
        planned_shipment_date=data["planned_shipment_date"],
        planned_shipment_label=format_short_date(planned_shipment),
        is_synthetic=bool(data["is_synthetic"]),
        disclaimer=data["disclaimer"],
    )

    recovery_cfg = RecoveryConfig(**data["recovery_config"])

    return PlannerResponse(
        order=order_meta,
        recovery_config=recovery_cfg,
        current_schedule=current_schedule,
        comparison=comparison,
    )
