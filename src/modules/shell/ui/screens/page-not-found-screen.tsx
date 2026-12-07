import type { ReactNode } from "react";
import { NotFoundScreen } from "#/shared/ui/not-found-screen";

/** An address no route matches; the way back is the start page. */
export function PageNotFoundScreen(): ReactNode {
    return <NotFoundScreen />;
}
