import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_app/")({
    beforeLoad: () => {
        throw redirect({ to: "/getting-started", replace: true });
    },
});
