import { queryOptions } from "@tanstack/react-query";
import { getAppSwitchStates } from "#/modules/app-switches/server/app-switch-functions";

export const APP_SWITCHES_QUERY_KEY = ["app-switches"] as const;
// Every app navigation reads the switches; an admin's change reaches other people within a minute
// (the admin's own screen refreshes at once, and the maintenance page always asks again).
const APP_SWITCHES_STALE_MILLISECONDS = 60 * 1000;

export function appSwitchStatesQueryOptions() {
    return queryOptions({
        queryKey: APP_SWITCHES_QUERY_KEY,
        queryFn: () => getAppSwitchStates(),
        staleTime: APP_SWITCHES_STALE_MILLISECONDS,
    });
}
