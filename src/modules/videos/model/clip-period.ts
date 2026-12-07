import { tz } from "@date-fns/tz";
import { differenceInCalendarWeeks } from "date-fns";
import type { LibraryClip } from "#/modules/videos/model/video-views";
import { DISPLAY_TIME_ZONE } from "#/shared/ui/format";

/** Weeks start on Monday and follow the users' clock, so a clip made Sunday night stays in its week. */
const WEEK_OPTIONS = { in: tz(DISPLAY_TIME_ZONE), weekStartsOn: 1 } as const;
const LAST_WEEK = 1;

export const CLIP_PERIODS = [
    { id: "this-week", title: "Esta semana" },
    { id: "last-week", title: "Semana passada" },
    { id: "older", title: "Antes" },
] as const;

export type ClipPeriodId = (typeof CLIP_PERIODS)[number]["id"];

export interface ClipPeriodGroup {
    id: ClipPeriodId;
    title: string;
    items: Array<LibraryClip>;
}

/** A date from the future (a clock ahead of the server's) counts as this week. */
export function toClipPeriod(createdAt: string, now: Date): ClipPeriodId {
    const weeksAgo = differenceInCalendarWeeks(now, new Date(createdAt), WEEK_OPTIONS);

    if (Number.isNaN(weeksAgo) === true) {
        return "older";
    }

    if (weeksAgo < LAST_WEEK) {
        return "this-week";
    }

    if (weeksAgo === LAST_WEEK) {
        return "last-week";
    }

    return "older";
}

/** The clips in their periods, keeping their order; periods with no clip are left out. */
export function groupClipsByPeriod(items: Array<LibraryClip>, now: Date): Array<ClipPeriodGroup> {
    const periodIds = items.map((item) => toClipPeriod(item.createdAt, now));

    return CLIP_PERIODS.map((period) => ({
        id: period.id,
        title: period.title,
        items: items.filter((_, index) => periodIds[index] === period.id),
    })).filter((group) => group.items.length > 0);
}
