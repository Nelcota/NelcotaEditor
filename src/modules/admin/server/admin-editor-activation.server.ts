import { subDays, subHours } from "date-fns";
import { and, eq, gte, isNotNull, lte, sql } from "drizzle-orm";
import type { SQL, SQLWrapper } from "drizzle-orm";
import { db } from "#/db/database.server";
import type { EditorActivationOverview } from "#/modules/admin/model/admin-views";
import { editorMilestones, user, USER_ROLE } from "#/modules/auth/auth.schema";
import type { EditorMilestone } from "#/modules/auth/model/editor-milestone";

const COHORT_DAYS = 30;
const WINDOW_HOURS = 24;

function countMilestone(milestone: EditorMilestone): SQL<number> {
    return sql<number>`count(*) filter (where ${editorMilestones.milestone} = ${milestone})`.mapWith(
        Number,
    );
}

function medianDuration(duration: SQLWrapper): SQL<number | null> {
    return sql<number | null>`percentile_cont(0.5) within group (order by ${duration})`.mapWith(
        Number,
    );
}

/** Excludes accounts that have not had the full window, and accounts created before tracking. */
export async function summarizeEditorActivation(
    now = new Date(),
): Promise<EditorActivationOverview> {
    const [counts] = await db
        .select({
            signups: sql<number>`count(distinct ${user.id})`.mapWith(Number),
            connected: countMilestone("claude_connected"),
            uploaded: countMilestone("first_upload"),
            ready: countMilestone("first_ready"),
            downloaded: countMilestone("first_download"),
            handoffWaitMs: medianDuration(editorMilestones.handoffWaitMs),
            queueWaitMs: medianDuration(editorMilestones.queueWaitMs),
            renderDurationMs: medianDuration(editorMilestones.renderDurationMs),
        })
        .from(user)
        .leftJoin(
            editorMilestones,
            and(
                eq(editorMilestones.userId, user.id),
                gte(editorMilestones.createdAt, user.createdAt),
                sql`${editorMilestones.createdAt} <= ${user.createdAt} + interval '24 hours'`,
            ),
        )
        .where(
            and(
                eq(user.role, USER_ROLE),
                isNotNull(user.editorTrackingStartedAt),
                gte(user.createdAt, subDays(now, COHORT_DAYS)),
                lte(user.createdAt, subHours(now, WINDOW_HOURS)),
            ),
        );

    if (counts === undefined) {
        throw new Error("Editor activation totals returned no row");
    }

    const { handoffWaitMs, queueWaitMs, renderDurationMs, ...totals } = counts;
    return {
        cohortDays: COHORT_DAYS,
        ...totals,
        medianTimings: { handoffWaitMs, queueWaitMs, renderDurationMs },
    };
}
