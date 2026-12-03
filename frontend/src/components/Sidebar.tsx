import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Factory,
  RotateCcw,
  Sliders,
  Zap,
} from "lucide-react";
import type { OrderMetadata, ScenarioType } from "../types";

interface SidebarProps {
  order: OrderMetadata;
  activeScenario: ScenarioType;
  overtimeRate: number;
  isSubmitting: boolean;
  onSelectScenario: (scenario: ScenarioType) => void;
  onOvertimeRateChange: (rate: number) => void;
}

export function Sidebar({
  order,
  activeScenario,
  overtimeRate,
  isSubmitting,
  onSelectScenario,
  onOvertimeRateChange,
}: SidebarProps) {
  const stepItems: Array<{
    key: ScenarioType;
    step: string;
    title: string;
    subtitle: string;
    icon: typeof CheckCircle2;
  }> = [
    {
      key: "original",
      step: "01",
      title: "Baseline Schedule",
      subtitle: "15-day sequential plan",
      icon: CheckCircle2,
    },
    {
      key: "delayed",
      step: "02",
      title: "3-Day Fabric Delay",
      subtitle: "Downstream impact check",
      icon: AlertTriangle,
    },
    {
      key: "recovery",
      step: "03",
      title: "Stitching Recovery",
      subtitle: "-1 day via overtime capacity",
      icon: Zap,
    },
  ];

  return (
    <aside className="flex w-full flex-col justify-between bg-slate-900 text-slate-100 lg:w-72 lg:shrink-0">
      <div className="p-6">
        {/* Brand */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-400/30">
              <Factory className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-sm font-semibold tracking-tight text-white">
                DAITA Recovery Planner
              </h1>
              <p className="text-[11px] font-medium text-slate-400">
                Independent PoC
              </p>
            </div>
          </div>
        </div>

        {/* Active Sample Order */}
        <div className="mt-6 rounded-xl border border-slate-800 bg-slate-800/60 p-3.5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <ClipboardList className="h-3.5 w-3.5 text-indigo-400" />
              Active Sample Order
            </span>
            <span className="rounded bg-slate-700/80 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">
              Synthetic
            </span>
          </div>
          <div className="mt-2.5">
            <div className="text-base font-semibold text-white">
              {order.order_id}
            </div>
            <div className="text-xs text-slate-300">
              {order.product} · {order.quantity.toLocaleString()} {order.unit}
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-slate-700/70 pt-2 text-[11px] text-slate-400">
              <span>Target shipment</span>
              <span className="font-medium text-slate-200">
                {order.planned_shipment_label}
              </span>
            </div>
          </div>
        </div>

        {/* Interactive Demo Flow Navigation */}
        <div className="mt-6">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Demo Scenario Flow
            </span>
            {activeScenario !== "original" && (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => onSelectScenario("original")}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-300 hover:text-indigo-200 disabled:opacity-50"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            )}
          </div>
          <nav className="space-y-1.5" aria-label="Scenario flow">
            {stepItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeScenario === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => onSelectScenario(item.key)}
                  className={`flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left transition ${
                    isActive
                      ? "bg-indigo-500/20 text-white ring-1 ring-indigo-400/40"
                      : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
                  } disabled:opacity-60`}
                >
                  <Icon
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      isActive ? "text-indigo-300" : "text-slate-500"
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium">{item.title}</span>
                      <span className="text-[10px] font-mono text-slate-400">
                        {item.step}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-400">
                      {item.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Configurable Synthetic Overtime Rate */}
        <div className="mt-6 rounded-xl border border-slate-800 bg-slate-800/40 p-3.5">
          <label
            htmlFor="overtime-rate-input"
            className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400"
          >
            <Sliders className="h-3.5 w-3.5 text-amber-400" />
            Synthetic Overtime Rate
          </label>
          <div className="mt-2 flex items-center rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 focus-within:border-indigo-400">
            <span className="text-xs font-medium text-slate-400">$</span>
            <input
              id="overtime-rate-input"
              type="number"
              min={0}
              max={100000}
              step={100}
              value={overtimeRate}
              onChange={(e) => {
                const parsed = Number(e.target.value);
                if (!Number.isNaN(parsed) && parsed >= 0 && parsed <= 100000) {
                  onOvertimeRateChange(parsed);
                }
              }}
              className="w-full bg-transparent px-1.5 text-sm font-medium text-white tabular-nums focus:outline-none"
            />
            <span className="text-[11px] text-slate-400">/ day</span>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
            Illustrative synthetic rate used to estimate stitching overtime cost.
          </p>
        </div>
      </div>

      {/* Disclaimer Footer */}
      <div className="border-t border-slate-800 p-5">
        <p className="text-[11px] leading-relaxed text-slate-400">
          {order.disclaimer}
        </p>
      </div>
    </aside>
  );
}
