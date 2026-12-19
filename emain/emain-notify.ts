// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

export type NotifyClickDeps = {
    getWaveWindowByWorkspaceId: (workspaceId: string) => NotifyTargetWindow;
    getWaveWindowByTabId: (tabId: string) => NotifyTargetWindow;
    setBlockFocus: (tabId: string, blockId: string) => Promise<void>;
    magnifyBlock?: (tabId: string, blockId: string) => Promise<void>;
};

type NotifyTargetWindow = {
    focus: () => void;
    show: () => void;
    isMinimized: () => boolean;
    restore: () => void;
    setActiveTab: (tabId: string, setInBackend: boolean) => Promise<void>;
    waitForTabReady: (tabId: string) => Promise<void>;
};

function getTargetWindow(notificationOptions: WaveNotificationOptions, deps: NotifyClickDeps): NotifyTargetWindow {
    if (notificationOptions.tabid) {
        const tabWindow = deps.getWaveWindowByTabId(notificationOptions.tabid);
        if (tabWindow != null) {
            return tabWindow;
        }
    }
    if (notificationOptions.workspaceid) {
        return deps.getWaveWindowByWorkspaceId(notificationOptions.workspaceid);
    }
    return null;
}

export async function handleWaveNotificationClick(
    notificationOptions: WaveNotificationOptions,
    deps: NotifyClickDeps
): Promise<void> {
    if (!notificationOptions?.tabid || !notificationOptions?.blockid) {
        return;
    }

    const ww = getTargetWindow(notificationOptions, deps);
    if (ww == null) {
        console.log(
            `notify click: no window found for workspace=${notificationOptions.workspaceid} tab=${notificationOptions.tabid}`
        );
        return;
    }

    if (ww.isMinimized()) {
        ww.restore();
    }
    ww.show();
    ww.focus();
    await ww.setActiveTab(notificationOptions.tabid, true);
    await ww.waitForTabReady(notificationOptions.tabid);
    await deps.setBlockFocus(notificationOptions.tabid, notificationOptions.blockid);
    if (notificationOptions.magnified) {
        await deps.magnifyBlock?.(notificationOptions.tabid, notificationOptions.blockid);
    }
}
