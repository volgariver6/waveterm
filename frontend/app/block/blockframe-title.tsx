// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

import { WOS } from "@/app/store/global";
import { TabRpcClient } from "@/app/store/wshrpcutil";
import { useWaveEnv } from "@/app/waveenv/waveenv";
import * as jotai from "jotai";
import * as React from "react";
import { BlockEnv } from "./blockenv";

type BlockFrameTitleProps = {
    blockId: string;
    defaultTitle: string;
};

const BlockFrame_Title = React.memo(({ blockId, defaultTitle }: BlockFrameTitleProps) => {
    const waveEnv = useWaveEnv<BlockEnv>();
    // SetMetaCommand ignores display:* keys unless special merging is enabled.
    const customTitle = jotai.useAtomValue(waveEnv.getBlockMetaKeyAtom(blockId, "frame:title"));
    const [isEditing, setIsEditing] = React.useState(false);
    const [draftTitle, setDraftTitle] = React.useState("");
    const inputRef = React.useRef<HTMLInputElement>(null);
    const cancelEditingRef = React.useRef(false);
    const displayTitle = customTitle || defaultTitle || "Block";

    React.useEffect(() => {
        if (!isEditing) {
            return;
        }
        inputRef.current?.focus();
        inputRef.current?.select();
    }, [isEditing]);

    const startEditing = (event: React.MouseEvent) => {
        event.preventDefault();
        event.stopPropagation();
        cancelEditingRef.current = false;
        setDraftTitle(displayTitle);
        setIsEditing(true);
    };

    const saveTitle = async () => {
        setIsEditing(false);
        const nextTitle = draftTitle.trim();
        if (nextTitle === displayTitle || (!nextTitle && !customTitle)) {
            return;
        }
        try {
            await waveEnv.rpc.SetMetaCommand(TabRpcClient, {
                oref: WOS.makeORef("block", blockId),
                meta: { "frame:title": nextTitle || null },
            });
        } catch (error) {
            console.error("Failed to update block title", blockId, error);
        }
    };

    return (
        <div className="block-frame-title-wrapper">
            {isEditing ? (
                <input
                    ref={inputRef}
                    className="block-frame-title-input"
                    aria-label="Block title"
                    maxLength={80}
                    value={draftTitle}
                    onChange={(event) => setDraftTitle(event.target.value)}
                    onPointerDown={(event) => event.stopPropagation()}
                    onClick={(event) => event.stopPropagation()}
                    onBlur={() => {
                        if (cancelEditingRef.current) {
                            setIsEditing(false);
                            return;
                        }
                        void saveTitle();
                    }}
                    onKeyDown={(event) => {
                        event.stopPropagation();
                        if (event.key === "Enter") {
                            event.preventDefault();
                            inputRef.current?.blur();
                        } else if (event.key === "Escape") {
                            event.preventDefault();
                            cancelEditingRef.current = true;
                            inputRef.current?.blur();
                        }
                    }}
                />
            ) : (
                <div
                    className="block-frame-title ellipsis"
                    title={`${displayTitle}\nDouble-click to edit`}
                    onDoubleClick={startEditing}
                >
                    {displayTitle}
                </div>
            )}
        </div>
    );
});
BlockFrame_Title.displayName = "BlockFrame_Title";

export { BlockFrame_Title };
