export type ScenarioType = "original" | "delayed" | "recovery";
export type OrderStatusLevel = "on_track" | "at_risk" | "recovering";

export interface OrderMetadata {
  order_id: string;
  product: string;
  quantity: number;
  unit: string;
  start_date: string;
  planned_shipment_date: string;
  planned_shipment_label: string;
  is_synthetic: boolean;
  disclaimer: string;
}

export interface RecoveryConfig {
  target_milestone_id: string;
  default_recovery_days: number;
  max_recovery_days: number;
  default_overtime_cost_per_day: number;
  currency: string;
  cost_disclaimer: string;
}

export interface ScheduledMilestone {
  id: string;
  sequence: number;
  name: string;
  department: string;
  status: string;
  original_duration_days: number;
  duration_days: number;
  original_start_date: string;
  original_end_date: string;
  start_date: string;
  end_date: string;
  start_offset_days: number;
  original_start_offset_days: number;
  shift_days: number;
  duration_delta_days: number;
  is_delayed: boolean;
  is_recovered: boolean;
}

export interface ScheduleSummary {
  scenario: ScenarioType;
  fabric_delay_days: number;
  stitching_recovery_days: number;
  overtime_cost_per_day: number;
  planned_shipment_date: string;
  planned_shipment_label: string;
  projected_shipment_date: string;
  projected_shipment_label: string;
  total_duration_days: number;
  elapsed_days: number;
  completed_milestones: number;
  total_milestones: number;
  progress_percent: number;
  days_late: number;
  days_recovered: number;
  estimated_overtime_cost: number;
  order_status: string;
  status_level: OrderStatusLevel;
  explanation: string;
  milestones: ScheduledMilestone[];
}

export interface ComparisonRow {
  key: ScenarioType;
  label: string;
  shipment_date: string;
  shipment_label: string;
  total_duration_days: number;
  days_late: number;
  days_recovered: number;
  estimated_additional_cost: number;
  cost_label: string;
  is_active: boolean;
}

export interface SimulationRequest {
  fabric_delay_days: number;
  stitching_recovery_days: number;
  overtime_cost_per_day?: number;
}

export interface PlannerResponse {
  order: OrderMetadata;
  recovery_config: RecoveryConfig;
  current_schedule: ScheduleSummary;
  comparison: ComparisonRow[];
}
