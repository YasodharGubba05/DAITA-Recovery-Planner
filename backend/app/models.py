from __future__ import annotations

from typing import Literal
from pydantic import BaseModel, Field


ScenarioType = Literal["original", "delayed", "recovery"]
OrderStatusLevel = Literal["on_track", "at_risk", "recovering"]


class OrderMetadata(BaseModel):
    order_id: str
    product: str
    quantity: int
    unit: str
    start_date: str
    planned_shipment_date: str
    planned_shipment_label: str
    is_synthetic: bool
    disclaimer: str


class RecoveryConfig(BaseModel):
    target_milestone_id: str
    default_recovery_days: int
    max_recovery_days: int
    default_overtime_cost_per_day: float
    currency: str
    cost_disclaimer: str


class ScheduledMilestone(BaseModel):
    id: str
    sequence: int
    name: str
    department: str
    status: str
    original_duration_days: int
    duration_days: int
    original_start_date: str
    original_end_date: str
    start_date: str
    end_date: str
    start_offset_days: int
    original_start_offset_days: int
    shift_days: int
    duration_delta_days: int
    is_delayed: bool
    is_recovered: bool


class ScheduleSummary(BaseModel):
    scenario: ScenarioType
    fabric_delay_days: int
    stitching_recovery_days: int
    overtime_cost_per_day: float
    planned_shipment_date: str
    planned_shipment_label: str
    projected_shipment_date: str
    projected_shipment_label: str
    total_duration_days: int
    elapsed_days: int
    completed_milestones: int
    total_milestones: int
    progress_percent: int
    days_late: int
    days_recovered: int
    estimated_overtime_cost: float
    order_status: str
    status_level: OrderStatusLevel
    explanation: str
    milestones: list[ScheduledMilestone]


class ComparisonRow(BaseModel):
    key: ScenarioType
    label: str
    shipment_date: str
    shipment_label: str
    total_duration_days: int
    days_late: int
    days_recovered: int
    estimated_additional_cost: float
    cost_label: str
    is_active: bool


class SimulationRequest(BaseModel):
    fabric_delay_days: int = Field(default=0, ge=0, le=30)
    stitching_recovery_days: int = Field(default=0, ge=0, le=4)
    overtime_cost_per_day: float | None = Field(default=None, ge=0, le=100000)


class PlannerResponse(BaseModel):
    order: OrderMetadata
    recovery_config: RecoveryConfig
    current_schedule: ScheduleSummary
    comparison: list[ComparisonRow]
