import type { ReactNode } from "react";
import {
    buildMonotonePath,
    buildValueTicks,
    pickLabelIndexes,
    toXPercent,
    toYPercent,
} from "#/modules/overview/model/chart-geometry";
import type { ChartPoint } from "#/modules/overview/model/chart-geometry";
import { formatDayLabel } from "#/modules/overview/model/format-metric";
import { cn } from "#/shared/ui/cn";
import { pluralize } from "#/shared/ui/pluralize";

export interface DailyPoint {
    day: string;
    clips: number;
}

/** Day labels under the chart; four short dates fit the narrowest card (320 px screen) without touching. */
const MAX_DAY_LABELS = 4;
/** Share of the axis near each edge where a label above the dot would be cut by the chart's side. */
const EDGE_SHARE = 0.2;
const FULL_PERCENT = 100;

type PeakLabelPosition = "top" | "left" | "right";

const PEAK_LABEL_CLASSES: Record<PeakLabelPosition, string> = {
    top: "bottom-2 left-0 -translate-x-1/2",
    left: "right-3 top-0 -translate-y-1/2",
    right: "left-3 top-0 -translate-y-1/2",
};

/** Near either side the peak's label leans inward, so a peak on the first or last day stays readable. */
function toPeakLabelPosition(xPercent: number): PeakLabelPosition {
    const position = xPercent / FULL_PERCENT;

    if (position >= 1 - EDGE_SHARE) {
        return "left";
    }

    if (position <= EDGE_SHARE) {
        return "right";
    }

    return "top";
}

/** The first label starts at the left edge and the last ends at the right; the rest are centred. */
function toDayLabelClass(index: number, lastIndex: number): string {
    if (index === 0 && lastIndex > 0) {
        return "";
    }

    if (index === lastIndex && lastIndex > 0) {
        return "-translate-x-full";
    }

    return "-translate-x-1/2";
}

function buildAreaPath(linePath: string, chartPoints: Array<ChartPoint>): string {
    const first = chartPoints[0];
    const last = chartPoints.at(-1);

    if (first === undefined || last === undefined) {
        return "";
    }

    return `${linePath} L${last.x},${FULL_PERCENT} L${first.x},${FULL_PERCENT} Z`;
}

interface PlotProps {
    chartPoints: Array<ChartPoint>;
    tickPercents: Array<number>;
}

/** Stretched to the box; strokes keep their width because they do not scale with it. */
function AreaPlot({ chartPoints, tickPercents }: PlotProps): ReactNode {
    const linePath = buildMonotonePath(chartPoints);

    return (
        <svg
            className="absolute inset-0 size-full overflow-visible"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
        >
            {tickPercents.map((percent) => (
                <line
                    key={percent}
                    x1="0"
                    x2="100"
                    y1={percent}
                    y2={percent}
                    stroke="var(--border)"
                    vectorEffect="non-scaling-stroke"
                />
            ))}
            <path
                d={buildAreaPath(linePath, chartPoints)}
                fill="var(--chart-current)"
                fillOpacity={0.08}
            />
            <path
                d={linePath}
                fill="none"
                stroke="var(--chart-current)"
                strokeWidth={2}
                vectorEffect="non-scaling-stroke"
            />
        </svg>
    );
}

function PeakMarker({ point, clips }: { point: ChartPoint; clips: number }): ReactNode {
    const labelClass = PEAK_LABEL_CLASSES[toPeakLabelPosition(point.x)];

    return (
        <span className="absolute" style={{ left: `${point.x}%`, top: `${point.y}%` }}>
            <span className="absolute size-2.5 -translate-1/2 rounded-full border border-card bg-chart-current" />
            <span
                className={cn("absolute font-bold whitespace-nowrap text-foreground", labelClass)}
            >
                {clips} {pluralize(clips, "corte", "cortes")}
            </span>
        </span>
    );
}

function ValueAxis({ ticks, top }: { ticks: Array<number>; top: number }): ReactNode {
    return (
        <div className="relative mt-6 w-8">
            {ticks.map((tick) => (
                <span
                    key={tick}
                    className="absolute end-0 -translate-y-1/2"
                    style={{ top: `${toYPercent(tick, top)}%` }}
                >
                    {tick}
                </span>
            ))}
        </div>
    );
}

function DayAxis({ points }: { points: Array<DailyPoint> }): ReactNode {
    const lastIndex = points.length - 1;
    const labels = pickLabelIndexes(points.length, MAX_DAY_LABELS).flatMap((index) => {
        const point = points[index];

        if (point === undefined) {
            return [];
        }

        return [{ index, day: point.day }];
    });

    return (
        <div className="relative col-start-2 me-2 h-4">
            {labels.map(({ index, day }) => (
                <span
                    key={day}
                    className={cn("absolute whitespace-nowrap", toDayLabelClass(index, lastIndex))}
                    style={{ left: `${toXPercent(index, points.length)}%` }}
                >
                    {formatDayLabel(day)}
                </span>
            ))}
        </div>
    );
}

interface DailyClipsChartProps {
    points: Array<DailyPoint>;
    peak: DailyPoint | null;
}

/** Clips per day as a smooth area, with round counts on the left and a few dates below. */
export function DailyClipsChart({ points, peak }: DailyClipsChartProps): ReactNode {
    const ticks = buildValueTicks(Math.max(0, ...points.map((point) => point.clips)));
    const top = ticks.at(-1) ?? 1;
    const chartPoints = points.map((point, index) => ({
        x: toXPercent(index, points.length),
        y: toYPercent(point.clips, top),
    }));
    const peakPoint = chartPoints[points.findIndex((point) => point.day === peak?.day)];

    return (
        <div className="grid gap-2">
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span aria-hidden="true" className="size-2 rounded-full bg-chart-current" />
                Cortes por dia
            </p>
            <div
                aria-hidden="true"
                className="grid h-48 grid-cols-[auto_minmax(0,1fr)] grid-rows-[minmax(0,1fr)_auto] gap-2 text-xs text-muted-foreground tabular-nums"
            >
                <ValueAxis ticks={ticks} top={top} />
                <div className="relative mt-6 me-2">
                    <AreaPlot
                        chartPoints={chartPoints}
                        tickPercents={ticks.map((tick) => toYPercent(tick, top))}
                    />
                    {peak !== null && peakPoint !== undefined && (
                        <PeakMarker point={peakPoint} clips={peak.clips} />
                    )}
                </div>
                <DayAxis points={points} />
            </div>
        </div>
    );
}
