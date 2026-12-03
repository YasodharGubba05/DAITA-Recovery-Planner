import { AlertTriangle, Info, RotateCcw, Sparkles, Zap } from "lucide-react";
import type { ScheduleSummary } from "../types";

interface ScenarioControlsProps {
  schedule: ScheduleSummary;
  isSubmitting: boolean;
  onSimulateDelay: () => void;
  onExploreRecovery: () => void;
  onReset: () => void;
}

export function ScenarioControlsAndExplanation({
  schedule,
  isSubmitting,
  onSimulateDelay,
  onExploreRecovery,
  onReset,
}: ScenarioControlsProps) {
  const isDelayActive = schedule.fabric_delay_days > 0;
  const isRecoveryActive = schedule.stitching_recovery_days > 0;

  const explanationBoxStyle =
    schedule.status_level === "at_risk"
      ? "border-rose-200 bg-rose-50/70 text-rose-950"
      : schedule.status_level === "recovering"
        ? "border-amber-200 bg-amber-50/70 text-amber-950"
        : "border-emerald-200 bg-emerald-50/70 text-emerald-950";

  const explanationIconColor =
    schedule.status_level === "at_risk"
      ? "text-rose-600"
      : schedule.status_level === "recovering"
        ? "text-amber-600"
        : "text-emerald-600";

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Scenario Simulation &amp; Recovery Controls
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Test upstream fabric disruption and evaluate stitching overtime
            capacity in real time via the FastAPI scheduling engine.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onSimulateDelay}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:opacity-60 ${
              isDelayActive && !isRecoveryActive
                ? "bg-rose-600 text-white shadow-xs hover:bg-rose-700 focus:ring-rose-500"
                : "border border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100 focus:ring-rose-400"
            }`}
          >
            <AlertTriangle className="h-4 w-4" />
            Simulate 3-Day Fabric Delay
          </button>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onExploreRecovery}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition focus:outline-none focus:ring-2 focus:ring-offset-1 disabled:opacity-60 ${
              isRecoveryActive
                ? "bg-indigo-600 text-white shadow-xs hover:bg-indigo-700 focus:ring-indigo-500"
                : "bg-slate-900 text-white shadow-xs hover:bg-slate-800 focus:ring-slate-600"
            }`}
          >
            <Zap className="h-4 w-4" />
            Explore Recovery Plan
          </button>

          {schedule.scenario !== "original" && (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onReset}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-300 disabled:opacity-60"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Baseline
            </button>
          )}
        </div>
      </div>

      {/* Deterministic Backend Explanation */}
      <div
        className={`mt-4 flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-start sm:justify-between ${explanationBoxStyle}`}
      >
        <div className="flex items-start gap-3">
          {schedule.status_level === "on_track" ? (
            <Info
              className={`mt-0.5 h-4 w-4 shrink-0 ${explanationIconColor}`}
            />
          ) : (
            <Sparkles
              className={`mt-0.5 h-4 w-4 shrink-0 ${explanationIconColor}`}
            />
          )}
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider opacity-75">
              Calculated Schedule Impact
            </div>
            <p className="mt-1 text-sm leading-relaxed font-medium">
              {schedule.explanation}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-3 border-t border-black/10 pt-3 text-xs sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4">
          <div>
            <div className="opacity-70">Days late</div>
            <div className="mt-0.5 font-semibold tabular-nums">
              {schedule.days_late}d
            </div>
          </div>
          <div>
            <div className="opacity-70">Recovered</div>
            <div className="mt-0.5 font-semibold tabular-nums">
              {schedule.days_recovered}d
            </div>
          </div>
          <div>
            <div className="opacity-70">Overtime est.</div>
            <div className="mt-0.5 font-semibold tabular-nums">
              ${schedule.estimated_overtime_cost.toLocaleString()}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
