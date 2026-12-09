/** A point in percent of the plot: x from the left edge, y from the top edge. */
export interface ChartPoint {
    x: number;
    y: number;
}

/** At most this many gaps between value ticks, so the axis keeps four or five round numbers. */
const MAX_TICK_INTERVALS = 4;
const NICE_STEP_MULTIPLIERS = [1, 2, 5, 10];
const FULL_PERCENT = 100;
const HALF_PERCENT = 50;
const BEZIER_THIRD = 3;

export class InvalidChartValueError extends Error {
    constructor(value: number) {
        super(`Chart values must be finite and not negative, got ${value}`);
        this.name = "InvalidChartValueError";
    }
}

function pickTickStep(maxValue: number): number {
    const roughStep = Math.max(1, maxValue / MAX_TICK_INTERVALS);
    const magnitude = 10 ** Math.floor(Math.log10(roughStep));
    const multiplier = NICE_STEP_MULTIPLIERS.find(
        (candidate) => candidate * magnitude >= roughStep,
    );

    return (multiplier ?? 1) * magnitude;
}

/** Whole, round ticks from 0 up to the first one at or above the largest value: 7 → 0, 2, 4, 6, 8. */
export function buildValueTicks(maxValue: number): Array<number> {
    if (Number.isFinite(maxValue) === false || maxValue < 0) {
        throw new InvalidChartValueError(maxValue);
    }

    const step = pickTickStep(maxValue);
    const top = Math.max(step, Math.ceil(maxValue / step) * step);
    const ticks: Array<number> = [];

    for (let tick = 0; tick <= top; tick += step) {
        ticks.push(tick);
    }

    return ticks;
}

/**
 * Every step-th index from the first, with the smallest step that keeps at most `maxLabels`: the
 * gaps stay even, so the last label never crowds the one before it.
 */
export function pickLabelIndexes(count: number, maxLabels: number): Array<number> {
    if (count <= 0 || maxLabels <= 0) {
        return [];
    }

    if (maxLabels === 1) {
        return [0];
    }

    const step = Math.max(1, Math.ceil((count - 1) / (maxLabels - 1)));
    const indexes: Array<number> = [];

    for (let index = 0; index < count; index += step) {
        indexes.push(index);
    }

    return indexes;
}

/** Left edge in percent of the item at `index`; a single item sits in the middle. */
export function toXPercent(index: number, count: number): number {
    if (count <= 1) {
        return HALF_PERCENT;
    }

    return (index / (count - 1)) * FULL_PERCENT;
}

/** Top edge in percent of `value` on an axis from 0 (bottom) to `top`. */
export function toYPercent(value: number, top: number): number {
    if (top <= 0) {
        return FULL_PERCENT;
    }

    return FULL_PERCENT - (value / top) * FULL_PERCENT;
}

function slopeBetween(from: ChartPoint, to: ChartPoint): number {
    return (to.y - from.y) / (to.x - from.x);
}

/** Tangent at a middle point (Fritsch-Carlson), flat where the line turns so it never overshoots. */
function innerTangent(previous: ChartPoint, current: ChartPoint, next: ChartPoint): number {
    const leftWidth = current.x - previous.x;
    const rightWidth = next.x - current.x;
    const leftSlope = slopeBetween(previous, current);
    const rightSlope = slopeBetween(current, next);

    if (leftSlope * rightSlope <= 0) {
        return 0;
    }

    const blended = (leftSlope * rightWidth + rightSlope * leftWidth) / (leftWidth + rightWidth);
    const limit = Math.min(Math.abs(leftSlope), Math.abs(rightSlope), Math.abs(blended) / 2);

    return 2 * Math.sign(leftSlope) * limit;
}

/** Tangent at an end point, from the slope to its neighbour and the neighbour's tangent. */
function edgeTangent(from: ChartPoint, to: ChartPoint, neighbourTangent: number): number {
    return (3 * slopeBetween(from, to) - neighbourTangent) / 2;
}

function buildInnerTangents(points: ReadonlyArray<ChartPoint>): Array<number> {
    return points.map((point, index) => {
        const previous = points[index - 1];
        const next = points[index + 1];

        if (previous === undefined || next === undefined) {
            return 0;
        }

        return innerTangent(previous, point, next);
    });
}

/** Two points make a straight line; more get a curve whose ends follow their neighbours. */
function buildTangents(points: ReadonlyArray<ChartPoint>): Array<number> {
    const first = points[0];
    const second = points[1];
    const beforeLast = points.at(-2);
    const last = points.at(-1);

    if (
        first === undefined ||
        second === undefined ||
        beforeLast === undefined ||
        last === undefined
    ) {
        return points.map(() => 0);
    }

    if (points.length === 2) {
        const slope = slopeBetween(first, second);
        return [slope, slope];
    }

    const tangents = buildInnerTangents(points);
    tangents[0] = edgeTangent(first, second, tangents[1] ?? 0);
    tangents[points.length - 1] = edgeTangent(beforeLast, last, tangents.at(-2) ?? 0);
    return tangents;
}

function formatNumber(value: number): string {
    return String(Math.round(value * 100) / 100);
}

/** An SVG path through the points as a smooth curve that keeps every rise and fall (monotone in x). */
export function buildMonotonePath(points: ReadonlyArray<ChartPoint>): string {
    const first = points[0];

    if (first === undefined) {
        return "";
    }

    const tangents = buildTangents(points);
    const commands = [`M${formatNumber(first.x)},${formatNumber(first.y)}`];

    for (let index = 1; index < points.length; index += 1) {
        const from = points[index - 1] ?? first;
        const to = points[index] ?? first;
        const third = (to.x - from.x) / BEZIER_THIRD;
        const fromControlY = from.y + third * (tangents[index - 1] ?? 0);
        const toControlY = to.y - third * (tangents[index] ?? 0);
        commands.push(
            `C${formatNumber(from.x + third)},${formatNumber(fromControlY)} ${formatNumber(to.x - third)},${formatNumber(toControlY)} ${formatNumber(to.x)},${formatNumber(to.y)}`,
        );
    }

    return commands.join(" ");
}
