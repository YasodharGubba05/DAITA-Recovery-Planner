import { useCallback, useEffect, useState } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { fetchBaselineOrder, simulateSchedule } from "./api";
import { ComparisonSection } from "./components/ComparisonSection";
import { KpiCards } from "./components/KpiCards";
import { ProductionTimeline } from "./components/ProductionTimeline";
import { ScenarioControlsAndExplanation } from "./components/ScenarioControlsAndExplanation";
import { Sidebar } from "./components/Sidebar";
import type { PlannerResponse, ScenarioType } from "./types";

export function App() {
  const [data, setData] = useState<PlannerResponse | null>(null);
  const [overtimeRate, setOvertimeRate] = useState<number>(1200);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadBaseline = useCallback(async () => {
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const response = await fetchBaselineOrder();
      setData(response);
      setOvertimeRate(response.recovery_config.default_overtime_cost_per_day);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Unable to connect to the FastAPI backend."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBaseline();
  }, [loadBaseline]);

  const runSimulation = useCallback(
    async (
      fabricDelayDays: number,
      stitchingRecoveryDays: number,
      rateOverride?: number
    ) => {
      setIsSubmitting(true);
      setErrorMessage(null);
      try {
        const response = await simulateSchedule({
          fabric_delay_days: fabricDelayDays,
          stitching_recovery_days: stitchingRecoveryDays,
          overtime_cost_per_day: rateOverride ?? overtimeRate,
        });
        setData(response);
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Simulation request failed. Please verify the backend is running."
        );
      } finally {
        setIsSubmitting(false);
      }
    },
    [overtimeRate]
  );

  const handleSimulateDelay = () => {
    void runSimulation(3, 0);
  };

  const handleExploreRecovery = () => {
    const activeDelay =
      data && data.current_schedule.fabric_delay_days > 0
        ? data.current_schedule.fabric_delay_days
        : 3;
    void runSimulation(activeDelay, 1);
  };

  const handleReset = () => {
    void runSimulation(0, 0);
  };

  const handleSelectScenario = (scenario: ScenarioType) => {
    if (scenario === "original") {
      handleReset();
    } else if (scenario === "delayed") {
      handleSimulateDelay();
    } else {
      handleExploreRecovery();
    }
  };

  const handleOvertimeRateChange = (nextRate: number) => {
    setOvertimeRate(nextRate);
    if (!data) return;
    const { fabric_delay_days, stitching_recovery_days } = data.current_schedule;
    void runSimulation(fabric_delay_days, stitching_recovery_days, nextRate);
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 text-sm font-medium text-slate-700 shadow-xs">
          <RefreshCw className="h-4 w-4 animate-spin text-indigo-600" />
          Loading DAITA Recovery Planner...
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md rounded-xl border border-rose-200 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2.5 text-rose-700">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <h1 className="text-base font-semibold">
              Backend Connection Error
            </h1>
          </div>
          <p className="mt-2 text-sm text-slate-600">
            {errorMessage ??
              "Could not fetch order schedule from the FastAPI server."}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Ensure the FastAPI backend is running on port 8000 and retry.
          </p>
          <button
            type="button"
            onClick={() => void loadBaseline()}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            <RefreshCw className="h-4 w-4" />
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  const { order, recovery_config, current_schedule, comparison } = data;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 lg:flex-row">
      <Sidebar
        order={order}
        activeScenario={current_schedule.scenario}
        overtimeRate={overtimeRate}
        isSubmitting={isSubmitting}
        onSelectScenario={handleSelectScenario}
        onOvertimeRateChange={handleOvertimeRateChange}
      />

      <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-6">
          {/* Top Header */}
          <header className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-semibold tracking-tight text-slate-900">
                  Production Delay &amp; Recovery Workspace
                </h2>
                <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                  Synthetic Sample Order
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                Evaluate downstream milestone impact and test stitching capacity
                recovery options to protect shipment targets.
              </p>
            </div>
            {isSubmitting && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600">
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                Recalculating...
              </span>
            )}
          </header>

          {/* Inline Error Banner */}
          {errorMessage && (
            <div
              role="alert"
              className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            >
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                <span>{errorMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorMessage(null)}
                className="text-xs font-semibold text-rose-700 hover:underline"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* KPI Summary Cards */}
          <KpiCards order={order} schedule={current_schedule} />

          {/* Simulation Controls & Deterministic Explanation */}
          <ScenarioControlsAndExplanation
            schedule={current_schedule}
            isSubmitting={isSubmitting}
            onSimulateDelay={handleSimulateDelay}
            onExploreRecovery={handleExploreRecovery}
            onReset={handleReset}
          />

          {/* Horizontal Production Milestone Timeline */}
          <ProductionTimeline
            startDate={order.start_date}
            schedule={current_schedule}
          />

          {/* Schedule Comparison Table */}
          <ComparisonSection
            rows={comparison}
            recoveryConfig={recovery_config}
            overtimeRate={overtimeRate}
            isSubmitting={isSubmitting}
            onSelectScenario={handleSelectScenario}
          />
        </div>
      </main>
    </div>
  );
}

export default App;
