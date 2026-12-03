import type { ScheduleSummary, ScheduledMilestone } from "../types";

interface ProductionTimelineProps {
  startDate: string;
  schedule: ScheduleSummary;
}

function formatDayTick(isoStart: string, offsetDays: number): {
  dayNum: string;
  monthShort: string;
  isTarget: boolean;
} {
  const [year, month, day] = isoStart.split("-").map(Number);
  const d = new Date(Date.UTC(year, month - 1, day + offsetDays));
  const monthShort = d.toLocaleString("en-US", {
    month: "short",
    timeZone: "UTC",
  });
  const dayNum = String(d.getUTCDate());
  return {
    dayNum,
    monthShort,
    isTarget: false,
  };
}

function formatShortRange(startIso: string, endIso: string): string {
  const fmt = (iso: string) => {
    const [year, month, day] = iso.split("-").map(Number);
    const d = new Date(Date.UTC(year, month - 1, day));
    const m = d.toLocaleString("en-US", { month: "short", timeZone: "UTC" });
    return `${m} ${d.getUTCDate()}`;
  };
  return startIso === endIso ? fmt(startIso) : `${fmt(startIso)} – ${fmt(endIso)}`;
}

function getBarAppearance(
  milestone: ScheduledMilestone,
  scenario: ScheduleSummary["scenario"]
): { barClass: string; badgeText: string | null; badgeClass: string } {
  if (milestone.is_recovered) {
    return {
      barClass: "bg-emerald-600 text-white shadow-xs",
      badgeText: `${Math.abs(milestone.duration_delta_days)}d OT`,
      badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    };
  }

  if (milestone.is_delayed) {
    const isSourceDelay = milestone.duration_delta_days > 0;
    if (scenario === "delayed" || isSourceDelay) {
      return {
        barClass: "bg-rose-500 text-white shadow-xs",
        badgeText: isSourceDelay
          ? `+${milestone.duration_delta_days}d delay`
          : `+${milestone.shift_days}d shift`,
        badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
      };
    }
    return {
      barClass: "bg-amber-500 text-white shadow-xs",
      badgeText: `+${milestone.shift_days}d net`,
      badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
    };
  }

  return {
    barClass: "bg-slate-800 text-white shadow-xs",
    badgeText: null,
    badgeClass: "",
  };
}

export function ProductionTimeline({
  startDate,
  schedule,
}: ProductionTimelineProps) {
  const baselineTotalDays = 15;
  const axisDays = Math.max(baselineTotalDays, schedule.total_duration_days);
  const ticks = Array.from({ length: axisDays }, (_, idx) => ({
    ...formatDayTick(startDate, idx),
    isTarget: idx === baselineTotalDays - 1,
  }));

  const targetPercent = ((baselineTotalDays - 0.5) / axisDays) * 100;

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Production Milestone Timeline
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Sequential 7-stage garment production schedule ({schedule.total_duration_days}{" "}
            days total)
          </p>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-slate-800" />
            On baseline
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-rose-500" />
            Delayed / shifted
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-amber-500" />
            Partially recovered
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-emerald-600" />
            Overtime recovery
          </span>
          {schedule.scenario !== "original" && (
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-4 rounded-xs border border-dashed border-slate-400 bg-slate-100" />
              Original slot
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 overflow-x-auto">
        <div className="min-w-[760px]">
          {/* Header Row */}
          <div className="flex items-end border-b border-slate-200 pb-2 text-[11px] font-medium text-slate-500">
            <div className="w-64 shrink-0 pr-4">Milestone &amp; Dates</div>
            <div
              className="relative grid flex-1 text-center"
              style={{
                gridTemplateColumns: `repeat(${axisDays}, minmax(0, 1fr))`,
              }}
            >
              {ticks.map((tick, index) => (
                <div
                  key={index}
                  className={`flex flex-col items-center leading-tight ${
                    tick.isTarget ? "font-semibold text-emerald-700" : ""
                  }`}
                >
                  <span className="text-[9px] uppercase tracking-wider opacity-75">
                    {index === 0 || tick.dayNum === "1" || tick.isTarget
                      ? tick.monthShort
                      : ""}
                  </span>
                  <span className="tabular-nums">{tick.dayNum}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Milestone Rows */}
          <div className="relative divide-y divide-slate-100">
            {schedule.milestones.map((milestone) => {
              const { barClass, badgeText, badgeClass } = getBarAppearance(
                milestone,
                schedule.scenario
              );
              const leftPct = (milestone.start_offset_days / axisDays) * 100;
              const widthPct = (milestone.duration_days / axisDays) * 100;
              const origLeftPct =
                (milestone.original_start_offset_days / axisDays) * 100;
              const origWidthPct =
                (milestone.original_duration_days / axisDays) * 100;
              const showGhost =
                milestone.shift_days !== 0 ||
                milestone.duration_delta_days !== 0;

              return (
                <div
                  key={milestone.id}
                  className="flex items-center py-3 transition hover:bg-slate-50/70"
                >
                  {/* Milestone Metadata */}
                  <div className="w-64 shrink-0 pr-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-slate-800">
                        {milestone.sequence}. {milestone.name}
                      </span>
                      <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700 tabular-nums">
                        {milestone.duration_days}d
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span>{milestone.department}</span>
                      <span className="tabular-nums">
                        {formatShortRange(
                          milestone.start_date,
                          milestone.end_date
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Gantt Track */}
                  <div className="relative h-9 flex-1">
                    {/* Day Grid Columns */}
                    <div
                      className="pointer-events-none absolute inset-0 grid"
                      style={{
                        gridTemplateColumns: `repeat(${axisDays}, minmax(0, 1fr))`,
                      }}
                    >
                      {ticks.map((_, idx) => (
                        <div
                          key={idx}
                          className="border-l border-slate-100 first:border-l-0"
                        />
                      ))}
                    </div>

                    {/* Planned Shipment Target Line */}
                    <div
                      className="pointer-events-none absolute top-0 bottom-0 z-10 border-l border-dashed border-emerald-500/60"
                      style={{ left: `${targetPercent}%` }}
                      title={`Planned shipment target: ${schedule.planned_shipment_label}`}
                    />

                    {/* Original Baseline Ghost Bar */}
                    {showGhost && (
                      <div
                        className="absolute top-1.5 h-6 rounded border border-dashed border-slate-300 bg-slate-100/70"
                        style={{
                          left: `${origLeftPct}%`,
                          width: `${origWidthPct}%`,
                        }}
                        title={`Original: ${formatShortRange(
                          milestone.original_start_date,
                          milestone.original_end_date
                        )} (${milestone.original_duration_days}d)`}
                      />
                    )}

                    {/* Current Projected Bar */}
                    <div
                      className={`absolute top-1.5 z-20 flex h-6 items-center justify-between overflow-hidden rounded px-2 text-[11px] font-medium transition-all duration-300 ${barClass}`}
                      style={{
                        left: `${leftPct}%`,
                        width: `${widthPct}%`,
                      }}
                      title={`${milestone.name}: ${formatShortRange(
                        milestone.start_date,
                        milestone.end_date
                      )} (${milestone.duration_days}d)`}
                    >
                      <span className="truncate tabular-nums">
                        {milestone.duration_days}d
                      </span>
                    </div>

                    {/* Delta tag positioned safely inside track bounds */}
                    {badgeText && (
                      <span
                        className={`absolute top-2 z-20 rounded border px-1.5 py-0.5 text-[10px] font-semibold whitespace-nowrap ${badgeClass}`}
                        style={
                          leftPct + widthPct > 86
                            ? {
                                right: `calc(${100 - leftPct}% + 6px)`,
                              }
                            : {
                                left: `calc(${leftPct + widthPct}% + 6px)`,
                              }
                        }
                      >
                        {badgeText}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Target Footer Note */}
          <div className="mt-2 flex items-center justify-end text-[11px] text-emerald-700">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-3 border-l border-dashed border-emerald-600" />
              Original target shipment: {schedule.planned_shipment_label}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
