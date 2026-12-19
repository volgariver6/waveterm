// Copyright 2026, Command Line Inc.
// SPDX-License-Identifier: Apache-2.0

package waveobj

import "testing"

func TestMergeMetaFrameTitle(t *testing.T) {
	meta := MetaMapType{MetaKey_View: "term"}
	updated := MergeMeta(meta, MetaMapType{MetaKey_FrameTitle: "MOI"}, false)
	if got := updated.GetString(MetaKey_FrameTitle, ""); got != "MOI" {
		t.Fatalf("frame:title = %q, want %q", got, "MOI")
	}
	cleared := MergeMeta(updated, MetaMapType{MetaKey_FrameTitle: nil}, false)
	if _, ok := cleared[MetaKey_FrameTitle]; ok {
		t.Fatalf("frame:title was not cleared")
	}
}

func TestMergeMetaDisplayKeysRequireSpecialMerge(t *testing.T) {
	meta := MetaMapType{MetaKey_View: "term"}
	update := MetaMapType{MetaKey_DisplayName: "MOI"}
	updated := MergeMeta(meta, update, false)
	if _, ok := updated[MetaKey_DisplayName]; ok {
		t.Fatalf("display:name was merged without special merging")
	}
	special := MergeMeta(meta, update, true)
	if got := special.GetString(MetaKey_DisplayName, ""); got != "MOI" {
		t.Fatalf("display:name = %q, want %q", got, "MOI")
	}
}
