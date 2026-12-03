import { Check } from "lucide-react";
import type { ComparisonRow, RecoveryConfig, ScenarioType } from "../types";

interface ComparisonSectionProps {
  rows: ComparisonRow[];
  recoveryConfig: RecoveryConfig;
  overtimeRate: number;
  isSubmitting: boolean;
  onSelectScenario: (scenario: ScenarioType) => void;
}

const ROW_ACCENT: Record<ScenarioType, string> = {
  original: "bg-emerald-500",
  delayed: "bg-rose-500",
  recovery: "bg-amber-500",
};

export function ComparisonSection({
  rows,
  recoveryConfig,
  overtimeRate,
  isSubmitting,
  onSelectScenario,
}: ComparisonSectionProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex flex-col gap-1 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Schedule Comparison: Baseline vs. Delayed vs. Recovery
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Side-by-side comparison computed by the backend scheduling engine.
            Click any row to view its timeline.
          </p>
        </div>
        <span className="text-[11px] font-medium text-slate-500">
          Synthetic OT rate: ${overtimeRate.toLocaleString()}/day
        </span>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[600px] border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <th className="py-2.5 pr-4">Scenario</th>
              <th className="px-4 py-2.5">Shipment Date</th>
              <th className="px-4 py-2.5">Days Late</th>
              <th className="px-4 py-2.5">Days Recovered</th>
              <th className="py-2.5 pl-4 text-right">
                Additional Estimated Cost
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => (
              <tr
                key={row.key}
                onClick={() => {
                  if (!isSubmitting) {
                    onSelectScenario(row.key);
                  }
                }}
                className={`cursor-pointer transition ${
                  row.is_active
                    ? "bg-indigo-50/60 hover:bg-indigo-50"
                    : "hover:bg-slate-50"
                }`}
              >
                <td className="py-3.5 pr-4">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${ROW_ACCENT[row.key]}`}
                    />
                    <span className="font-semibold text-slate-900">
                      {row.label}
                    </span>
                    {row.is_active && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                        <Check className="h-3 w-3" />
                        Active
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3.5 font-medium text-slate-800">
                  {row.shipment_label}
                  <span className="ml-1.5 text-xs font-normal text-slate-400">
                    ({row.total_duration_days}d)
                  </span>
                </td>
                <td className="px-4 py-3.5 tabular-nums">
                  {row.days_late === 0 ? (
                    <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                      0 days
                    </span>
                  ) : (
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${
                        row.key === "delayed"
                          ? "bg-rose-50 text-rose-700"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {row.days_late} {row.days_late === 1 ? "day" : "days"}
                    </span>
                  )}
                </td>
                <td className="px-4 py-3.5 tabular-nums">
                  {row.days_recovered > 0 ? (
                    <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                      +{row.days_recovered}{" "}
                      {row.days_recovered === 1 ? "day" : "days"}
                    </span>
                  ) : (
                    <span className="text-slate-400">0 days</span>
                  )}
                </td>
                <td className="py-3.5 pl-4 text-right font-medium text-slate-800 tabular-nums">
                  {row.cost_label}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-[11px] text-slate-500">
        * {recoveryConfig.cost_disclaimer}
      </p>
    </section>
  );
}
