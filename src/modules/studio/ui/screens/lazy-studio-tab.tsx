import { Suspense, lazy } from "react";
import type { ReactNode } from "react";
import type { StudioTabProps } from "#/modules/videos/model/studio-tab-props";
import { StudioLoading } from "#/modules/studio/ui/components/studio-loading";

/** The editor is the heaviest screen and most visits to a video never open it. */
const StudioTab = lazy(async () => {
    const studioTabModule = await import("#/modules/studio/ui/screens/studio-tab");

    return { default: studioTabModule.StudioTab };
});

/** The Studio tab, downloaded the first time it opens. */
export function LazyStudioTab(props: StudioTabProps): ReactNode {
    const details = props.details;

    return (
        <Suspense fallback={<StudioLoading videoId={details.video.id} clipId={props.clipId} />}>
            <StudioTab {...props} />
        </Suspense>
    );
}
