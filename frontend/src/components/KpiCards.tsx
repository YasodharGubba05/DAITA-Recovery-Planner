import { Calendar, CalendarClock, Package, TrendingUp } from "lucide-react";
import type { OrderMetadata, ScheduleSummary } from "../types";
import { StatusBadge } from "./StatusBadge";

interface KpiCardsProps {
  order: OrderMetadata;
  schedule: ScheduleSummary;
}

export function KpiCards({ order, schedule }: KpiCardsProps) {
  const projectedBorder =
    schedule.status_level === "at_risk"
      ? "border-rose-200 bg-rose-50/30"
      : schedule.status_level === "recovering"
        ? "border-amber-200 bg-amber-50/30"
        : "border-slate-200 bg-white";

  const projectedTextColor =
    schedule.status_level === "at_risk"
      ? "text-rose-700"
      : schedule.status_level === "recovering"
        ? "text-amber-800"
        : "text-emerald-700";

  const progressBarColor =
    schedule.status_level === "at_risk"
      ? "bg-rose-500"
      : schedule.status_level === "recovering"
        ? "bg-amber-500"
        : "bg-emerald-500";

  return (
    <section
      aria-label="Order summary metrics"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {/* Card 1: Sample Order */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500">
            Sample Order
          </span>
          <span className="rounded-lg bg-slate-100 p-2 text-slate-600">
            <Package className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-2xl font-semibold tracking-tight text-slate-900">
            {order.order_id}
          </span>
          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
            Synthetic
          </span>
        </div>
        <p className="mt-1.5 text-sm text-slate-600">
          {order.product} ·{" "}
          <span className="font-medium text-slate-800 tabular-nums">
            {order.quantity.toLocaleString()} {order.unit}
          </span>
        </p>
      </div>

      {/* Card 2: Planned Shipment Date */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500">
            Planned Shipment Date
          </span>
          <span className="rounded-lg bg-slate-100 p-2 text-slate-600">
            <Calendar className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-3 text-2xl font-semibold tracking-tight text-slate-900">
          {schedule.planned_shipment_label}
        </div>
        <p className="mt-1.5 text-sm text-slate-500">
          Original target (15-day baseline)
        </p>
      </div>

      {/* Card 3: Current Projected Shipment Date */}
      <div className={`rounded-xl border p-5 shadow-xs ${projectedBorder}`}>
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500">
            Current Projected Shipment
          </span>
          <span className="rounded-lg bg-white/80 p-2 text-slate-600 ring-1 ring-slate-200/70">
            <CalendarClock className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-3 flex items-baseline gap-2.5">
          <span
            className={`text-2xl font-semibold tracking-tight ${projectedTextColor}`}
          >
            {schedule.projected_shipment_label}
          </span>
          {schedule.days_late > 0 ? (
            <span
              className={`text-xs font-semibold ${
                schedule.status_level === "at_risk"
                  ? "text-rose-700"
                  : "text-amber-700"
              }`}
            >
              +{schedule.days_late}d late
            </span>
          ) : (
            <span className="text-xs font-semibold text-emerald-700">
              On target
            </span>
          )}
        </div>
        <p className="mt-1.5 text-sm text-slate-600 tabular-nums">
          Total lead time: {schedule.total_duration_days} days
          {schedule.days_recovered > 0 && (
            <span className="ml-1.5 font-medium text-emerald-700">
              ({schedule.days_recovered}d recovered)
            </span>
          )}
        </p>
      </div>

      {/* Card 4: Production Progress & Order Status */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500">
            Status &amp; Progress
          </span>
          <span className="rounded-lg bg-slate-100 p-2 text-slate-600">
            <TrendingUp className="h-4 w-4" />
          </span>
        </div>
        <div className="mt-3">
          <StatusBadge
            level={schedule.status_level}
            label={schedule.order_status}
          />
        </div>
        <div className="mt-3">
          <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums">
            <span>
              Day {schedule.elapsed_days} of {schedule.total_duration_days} ·{" "}
              {schedule.completed_milestones}/{schedule.total_milestones} done
            </span>
            <span className="font-semibold text-slate-800">
              {schedule.progress_percent}%
            </span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all duration-300 ${progressBarColor}`}
              style={{ width: `${Math.max(4, schedule.progress_percent)}%` }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
