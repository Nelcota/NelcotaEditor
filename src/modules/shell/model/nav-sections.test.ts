import { describe, expect, it } from "vitest";
import {
    ADMIN_MORE_NAV_SECTIONS,
    MORE_NAV_SECTIONS,
    PHONE_SECTIONS,
    WORK_NAV_SECTIONS,
    getSectionState,
    isAccountNavigationActive,
} from "#/modules/shell/model/nav-sections";

describe("shell navigation", () => {
    it.each([
        ["/getting-started", "/getting-started", "current"],
        ["/formats", "/formats", "current"],
        ["/edits/", "/edits", "current"],
        ["/edits/session-id", "/edits", "parent"],
        ["/overview", "/clips", "parent"],
        ["/videos/video-id", "/clips", "parent"],
        ["/clips-getting-started", "/clips", "parent"],
        ["/more", "/more", "current"],
        ["/lessons", "/more", "parent"],
        ["/support/ticket-id", "/more", "parent"],
        ["/claude", "/more", "parent"],
        ["/admin/users", "/more", "parent"],
    ])("selects exactly one mobile section for %s", (pathname, path, state) => {
        const sections = PHONE_SECTIONS.map((section) => ({
            path: section.path,
            state: getSectionState(section, pathname),
        }));

        expect(sections.filter((section) => section.state !== "none")).toEqual([{ path, state }]);
    });

    it("keeps the desktop destinations independent from edit history", () => {
        expect(WORK_NAV_SECTIONS.map((section) => section.path)).toEqual([
            "/getting-started",
            "/formats",
            "/edits",
            "/lessons",
            "/clips",
        ]);
        expect(
            WORK_NAV_SECTIONS.filter(
                (section) => getSectionState(section, "/edits/my-batch") !== "none",
            ).map((section) => section.path),
        ).toEqual(["/edits"]);
    });

    it("keeps admin out of the regular More list and account routes under the account menu", () => {
        expect(MORE_NAV_SECTIONS.map((section) => section.path)).toEqual([
            "/lessons",
            "/support",
            "/account",
        ]);
        expect(ADMIN_MORE_NAV_SECTIONS.at(-1)?.path).toBe("/admin");
        expect(isAccountNavigationActive("/claude")).toBe(true);
        expect(isAccountNavigationActive("/admin/videos")).toBe(true);
        expect(isAccountNavigationActive("/edits/my-batch")).toBe(false);
    });
});
