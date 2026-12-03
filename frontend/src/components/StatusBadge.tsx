import type { OrderStatusLevel } from "../types";

interface StatusBadgeProps {
  level: OrderStatusLevel;
  label: string;
}

const STYLE_MAP: Record<OrderStatusLevel, string> = {
  on_track: "bg-emerald-50 text-emerald-700 border-emerald-200",
  recovering: "bg-amber-50 text-amber-800 border-amber-200",
  at_risk: "bg-rose-50 text-rose-700 border-rose-200",
};

const DOT_MAP: Record<OrderStatusLevel, string> = {
  on_track: "bg-emerald-500",
  recovering: "bg-amber-500",
  at_risk: "bg-rose-500",
};

export function StatusBadge({ level, label }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${STYLE_MAP[level]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${DOT_MAP[level]}`} />
      {label}
    </span>
  );
}
