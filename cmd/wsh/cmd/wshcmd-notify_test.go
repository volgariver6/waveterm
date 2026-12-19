// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

package cmd

import (
	"os"
	"testing"
)

func TestBuildNotifyOptionsUsesCurrentWaveContext(t *testing.T) {
	t.Setenv("WAVETERM_TABID", "tab-123")
	t.Setenv("WAVETERM_BLOCKID", "block-456")
	t.Setenv("WAVETERM_WORKSPACEID", "workspace-789")

	opts := buildNotifyOptions("done", "Codex", false, true)

	if opts.Title != "Codex" {
		t.Fatalf("Title = %q, want %q", opts.Title, "Codex")
	}
	if opts.Body != "done" {
		t.Fatalf("Body = %q, want %q", opts.Body, "done")
	}
	if opts.Silent {
		t.Fatalf("Silent = true, want false")
	}
	if opts.TabId != "tab-123" {
		t.Fatalf("TabId = %q, want %q", opts.TabId, "tab-123")
	}
	if opts.BlockId != "block-456" {
		t.Fatalf("BlockId = %q, want %q", opts.BlockId, "block-456")
	}
	if opts.WorkspaceId != "workspace-789" {
		t.Fatalf("WorkspaceId = %q, want %q", opts.WorkspaceId, "workspace-789")
	}
	if !opts.Magnified {
		t.Fatalf("Magnified = false, want true")
	}
}

func TestBuildNotifyOptionsAllowsNoWaveContext(t *testing.T) {
	os.Unsetenv("WAVETERM_TABID")
	os.Unsetenv("WAVETERM_BLOCKID")
	os.Unsetenv("WAVETERM_WORKSPACEID")

	opts := buildNotifyOptions("done", "Codex", true, false)

	if !opts.Silent {
		t.Fatalf("Silent = false, want true")
	}
	if opts.TabId != "" || opts.BlockId != "" || opts.WorkspaceId != "" {
		t.Fatalf("unexpected navigation target: tab=%q block=%q workspace=%q", opts.TabId, opts.BlockId, opts.WorkspaceId)
	}
	if opts.Magnified {
		t.Fatalf("Magnified = true, want false")
	}
}
