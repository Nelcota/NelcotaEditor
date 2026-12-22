import { createFileRoute } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { PageNotFoundScreen } from "#/modules/shell/ui/screens/page-not-found-screen";
import { editWorkspaceSearchSchema } from "#/modules/viral-formats/model/edit-session";
import { uploadFormatVideoFile } from "#/modules/videos/client/upload-video-file";
import { deleteVideo } from "#/modules/videos/server/video-functions";
import { loadEditSessionTitle } from "#/modules/viral-formats/model/load-edit-session-title";
import { EditSessionScreen } from "#/modules/viral-formats/ui/screens/edit-session-screen";

export const Route = createFileRoute("/_app/edits/$sessionId")({
    validateSearch: editWorkspaceSearchSchema,
    loaderDeps: ({ search }) => ({ batchId: search.batch }),
    loader: async ({ context, params, deps }) => ({
        title: await loadEditSessionTitle(context.queryClient, params.sessionId, deps.batchId),
    }),
    head: ({ loaderData, match }) => {
        // A missing batch keeps the 404 page's title, which the root sets.
        if (match.status === "notFound") {
            return {};
        }

        return { meta: [{ title: `${loaderData?.title ?? "Edição"} · Editor Oculto` }] };
    },
    component: EditSessionRoute,
    notFoundComponent: PageNotFoundScreen,
});

/** The batch page; uploads and deletions belong to the videos module, so they are passed in. */
function EditSessionRoute(): ReactNode {
    const params = Route.useParams();
    const search = Route.useSearch();

    return (
        <EditSessionScreen
            sessionId={params.sessionId}
            batchId={search.batch}
            uploadVideo={uploadFormatVideoFile}
            deleteVideo={async (videoId) => await deleteVideo({ data: { videoId } })}
        />
    );
}
