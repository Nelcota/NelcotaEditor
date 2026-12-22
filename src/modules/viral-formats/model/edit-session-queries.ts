import { queryOptions } from "@tanstack/react-query";
import type { QueryClient } from "@tanstack/react-query";
import type { EditSessionView } from "#/modules/viral-formats/model/edit-session";
import {
    getMyEditSession,
    listMyEditHistory,
} from "#/modules/viral-formats/server/edit-session-functions";

const EDIT_SESSIONS_QUERY_KEY = ["edit-sessions"] as const;
/** While a video is being prepared or an edit renders the page checks this often for the next step. */
const BUSY_CHECK_MILLISECONDS = 3000;
/** Right after the request is pasted the person watches for the editor to take it. */
const WAITING_FOR_RECEIPT_MILLISECONDS = 10_000;
/** Once taken, the editor may need hours for every video, so the page checks less often. */
const WAITING_FOR_EDITS_MILLISECONDS = 30_000;

function hasVideoBeingPrepared(session: EditSessionView): boolean {
    return session.videos.some((video) => video.isReady === false && video.hasFailed === false);
}

function hasEditRendering(session: EditSessionView): boolean {
    return session.edits.some((edit) => edit.status === "queued" || edit.status === "rendering");
}

/** A usable video of a queued batch that Claude has not edited yet; a failed one never will be. */
function isWaitingForClaude(session: EditSessionView): boolean {
    if (session.status !== "queued") {
        return false;
    }

    const editedVideoIds = new Set(session.edits.map((edit) => edit.videoId));

    return session.videos.some(
        (video) => video.hasFailed === false && editedVideoIds.has(video.id) === false,
    );
}

function toRefetchInterval(session: EditSessionView): number | false {
    if (hasVideoBeingPrepared(session) === true || hasEditRendering(session) === true) {
        return BUSY_CHECK_MILLISECONDS;
    }

    if (isWaitingForClaude(session) === false) {
        return false;
    }

    if (session.stage === "send") {
        return WAITING_FOR_RECEIPT_MILLISECONDS;
    }

    return WAITING_FOR_EDITS_MILLISECONDS;
}

export function editSessionQueryOptions(sessionId: string, batchId?: string) {
    return queryOptions({
        queryKey: [...EDIT_SESSIONS_QUERY_KEY, sessionId, batchId ?? null],
        queryFn: () => getMyEditSession({ data: { sessionId, batchId } }),
        refetchInterval: (query) => {
            const session = query.state.data;

            if (session === null || session === undefined) {
                return false;
            }

            if (session.assets.some((asset) => asset.status === "pending")) {
                return BUSY_CHECK_MILLISECONDS;
            }

            return toRefetchInterval(session);
        },
        refetchIntervalInBackground: false,
    });
}

export function myEditHistoryQueryOptions() {
    return queryOptions({
        queryKey: [...EDIT_SESSIONS_QUERY_KEY, "history"],
        queryFn: () => listMyEditHistory(),
        refetchInterval: (query) => {
            const history = query.state.data;

            if (history === undefined) {
                return false;
            }

            const sessions = history.batches;

            if (
                sessions.some(
                    (session) => session.stage === "editing" || session.stage === "preparing",
                ) ||
                history.looseEdits.some(
                    (edit) => edit.status === "queued" || edit.status === "rendering",
                )
            ) {
                return BUSY_CHECK_MILLISECONDS;
            }

            if (
                sessions.some((session) => session.stage === "send" || session.stage === "received")
            ) {
                return WAITING_FOR_EDITS_MILLISECONDS;
            }

            return false;
        },
        refetchIntervalInBackground: false,
    });
}

/** After a change to a batch: its page and the lists that count its videos. */
export async function invalidateEditSessionQueries(queryClient: QueryClient): Promise<void> {
    await queryClient.invalidateQueries({ queryKey: EDIT_SESSIONS_QUERY_KEY });
}
