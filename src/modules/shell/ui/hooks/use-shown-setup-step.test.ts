// @vitest-environment happy-dom
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CHECKLIST_STEPS } from "#/modules/shell/model/getting-started";
import type { ChecklistStepId } from "#/modules/shell/model/getting-started";
import type { ChecklistEntry } from "#/modules/shell/ui/hooks/use-getting-started-checklist";
import { useShownSetupStep } from "#/modules/shell/ui/hooks/use-shown-setup-step";

function createEntries(doneIds: ReadonlyArray<ChecklistStepId>): ChecklistEntry[] {
    return CHECKLIST_STEPS.map((step) => ({
        ...step,
        isDone: doneIds.includes(step.id),
        toggle: vi.fn(),
    }));
}

afterEach(() => {
    cleanup();
});

describe("useShownSetupStep", () => {
    it("shows the first step not done yet", () => {
        const entries = createEntries(["lesson"]);

        const { result } = renderHook(() => useShownSetupStep(entries));

        expect(result.current.shown?.id).toBe("account");
    });

    it("shows the step the person picks, even one already done", () => {
        const entries = createEntries(["lesson"]);
        const { result } = renderHook(() => useShownSetupStep(entries));

        act(() => result.current.show("lesson"));

        expect(result.current.shown?.id).toBe("lesson");
    });

    it("marks a step done and moves to the next one still open", () => {
        const entries = createEntries(["install"]);
        const { result } = renderHook(() => useShownSetupStep(entries));
        const lesson = entries[0];

        if (lesson === undefined) {
            throw new Error("The checklist has no lesson step");
        }

        act(() => result.current.finish(lesson));

        expect(lesson.toggle).toHaveBeenCalledOnce();
        expect(result.current.shown?.id).toBe("account");
    });

    it("does not undo a step that was already done", () => {
        const entries = createEntries(["lesson"]);
        const { result } = renderHook(() => useShownSetupStep(entries));
        const lesson = entries[0];

        if (lesson === undefined) {
            throw new Error("The checklist has no lesson step");
        }

        act(() => result.current.finish(lesson));

        expect(lesson.toggle).not.toHaveBeenCalled();
    });

    it("shows no step once every step is done", () => {
        const entries = createEntries(["lesson", "account", "install", "pro"]);

        const { result } = renderHook(() => useShownSetupStep(entries));

        expect(result.current.shown).toBeUndefined();
    });
});
