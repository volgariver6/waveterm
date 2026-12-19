// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { describe, expect, it, vi } from "vitest";
import { handleWaveNotificationClick } from "./emain-notify";

function makeTargetWindow() {
    return {
        focus: vi.fn(),
        show: vi.fn(),
        isMinimized: vi.fn().mockReturnValue(false),
        restore: vi.fn(),
        setActiveTab: vi.fn().mockResolvedValue(undefined),
        waitForTabReady: vi.fn().mockResolvedValue(undefined),
    };
}

function makeDeps(ww: ReturnType<typeof makeTargetWindow>) {
    return {
        getWaveWindowByWorkspaceId: vi.fn().mockReturnValue(ww),
        getWaveWindowByTabId: vi.fn().mockReturnValue(ww),
        setBlockFocus: vi.fn().mockResolvedValue(undefined),
        magnifyBlock: vi.fn().mockResolvedValue(undefined),
    };
}

describe("handleWaveNotificationClick", () => {
    it("focuses the window, switches to the notification tab, and focuses the block", async () => {
        const ww = makeTargetWindow();
        const deps = makeDeps(ww);

        await handleWaveNotificationClick(
            {
                workspaceid: "workspace-1",
                tabid: "tab-1",
                blockid: "block-1",
            } as any,
            deps
        );

        expect(ww.show).toHaveBeenCalledTimes(1);
        expect(ww.focus).toHaveBeenCalledTimes(1);
        expect(ww.setActiveTab).toHaveBeenCalledWith("tab-1", true);
        expect(ww.waitForTabReady).toHaveBeenCalledWith("tab-1");
        expect(deps.setBlockFocus).toHaveBeenCalledWith("tab-1", "block-1");
        expect(deps.magnifyBlock).not.toHaveBeenCalled();
    });

    it("magnifies the block when the notification asks for magnified focus", async () => {
        const ww = makeTargetWindow();
        const deps = makeDeps(ww);

        await handleWaveNotificationClick(
            {
                workspaceid: "workspace-1",
                tabid: "tab-1",
                blockid: "block-1",
                magnified: true,
            } as any,
            deps
        );

        expect(ww.focus).toHaveBeenCalledTimes(1);
        expect(ww.setActiveTab).toHaveBeenCalledWith("tab-1", true);
        expect(ww.waitForTabReady).toHaveBeenCalledWith("tab-1");
        expect(deps.setBlockFocus).toHaveBeenCalledWith("tab-1", "block-1");
        expect(deps.magnifyBlock).toHaveBeenCalledWith("tab-1", "block-1");
    });

    it("prefers the window containing the target tab over the workspace window", async () => {
        const workspaceWindow = makeTargetWindow();
        const tabWindow = makeTargetWindow();
        const deps = makeDeps(workspaceWindow);
        deps.getWaveWindowByTabId.mockReturnValue(tabWindow);

        await handleWaveNotificationClick(
            {
                workspaceid: "stale-workspace",
                tabid: "tab-1",
                blockid: "block-1",
            } as any,
            deps
        );

        expect(deps.getWaveWindowByTabId).toHaveBeenCalledWith("tab-1");
        expect(deps.getWaveWindowByWorkspaceId).not.toHaveBeenCalled();
        expect(tabWindow.focus).toHaveBeenCalledTimes(1);
        expect(workspaceWindow.focus).not.toHaveBeenCalled();
        expect(deps.setBlockFocus).toHaveBeenCalledWith("tab-1", "block-1");
    });

    it("falls back to the workspace window when the target tab is not loaded", async () => {
        const ww = makeTargetWindow();
        const deps = makeDeps(ww);
        deps.getWaveWindowByTabId.mockReturnValue(null);

        await handleWaveNotificationClick(
            {
                workspaceid: "workspace-1",
                tabid: "tab-1",
                blockid: "block-1",
            } as any,
            deps
        );

        expect(deps.getWaveWindowByWorkspaceId).toHaveBeenCalledWith("workspace-1");
        expect(deps.getWaveWindowByTabId).toHaveBeenCalledWith("tab-1");
        expect(ww.focus).toHaveBeenCalledTimes(1);
        expect(ww.setActiveTab).toHaveBeenCalledWith("tab-1", true);
        expect(ww.waitForTabReady).toHaveBeenCalledWith("tab-1");
        expect(deps.setBlockFocus).toHaveBeenCalledWith("tab-1", "block-1");
        expect(deps.magnifyBlock).not.toHaveBeenCalled();
    });

    it("restores a minimized window before showing and focusing it", async () => {
        const ww = makeTargetWindow();
        ww.isMinimized.mockReturnValue(true);
        const deps = makeDeps(ww);

        await handleWaveNotificationClick(
            {
                workspaceid: "workspace-1",
                tabid: "tab-1",
                blockid: "block-1",
            } as any,
            deps
        );

        expect(ww.restore).toHaveBeenCalledTimes(1);
        expect(ww.restore.mock.invocationCallOrder[0]).toBeLessThan(ww.show.mock.invocationCallOrder[0]);
        expect(ww.show.mock.invocationCallOrder[0]).toBeLessThan(ww.focus.mock.invocationCallOrder[0]);
    });

    it("waits for the target tab to be ready before focusing the block", async () => {
        const ww = makeTargetWindow();
        const deps = makeDeps(ww);
        let markTabReady: () => void;
        ww.waitForTabReady.mockImplementation(
            () =>
                new Promise<void>((resolve) => {
                    markTabReady = resolve;
                })
        );

        const clickPromise = handleWaveNotificationClick(
            {
                workspaceid: "workspace-1",
                tabid: "tab-1",
                blockid: "block-1",
            } as any,
            deps
        );
        await vi.waitFor(() => expect(ww.waitForTabReady).toHaveBeenCalled());
        expect(deps.setBlockFocus).not.toHaveBeenCalled();

        markTabReady();
        await clickPromise;
        expect(deps.setBlockFocus).toHaveBeenCalledWith("tab-1", "block-1");
    });

    it("does nothing when the notification has no tab or block target", async () => {
        const ww = makeTargetWindow();
        const deps = makeDeps(ww);

        await handleWaveNotificationClick(
            {
                workspaceid: "workspace-1",
            } as any,
            deps
        );

        expect(ww.focus).not.toHaveBeenCalled();
        expect(ww.setActiveTab).not.toHaveBeenCalled();
        expect(ww.waitForTabReady).not.toHaveBeenCalled();
        expect(deps.setBlockFocus).not.toHaveBeenCalled();
        expect(deps.magnifyBlock).not.toHaveBeenCalled();
    });
});
