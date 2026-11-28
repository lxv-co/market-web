package slab

import (
	"bytes"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestPartitionAndSplicePreservesHydrationMarkers(t *testing.T) {
	rawHTML := []byte(`<!doctype html><html lang="en"><head><!--GO:HEAD_META--></head><body><!--nghm--><app-root ngh="0"><!----><div>ok</div></app-root><script id="ng-event-dispatch-contract" nonce="<!--GO:CSP_NONCE-->">window.__jsaction_bootstrap=1;</script><script id="ng-state" type="application/json" nonce="<!--GO:CSP_NONCE-->">{"edge":<!--GO:STATE_INJECT-->}</script></body></html>`)

	s, err := PartitionSlab(rawHTML, nil)
	if err != nil {
		t.Fatalf("PartitionSlab failed: %v", err)
	}

	var out bytes.Buffer
	err = s.RenderTo(&out, SplicePayload{
		HeadMetaHTML: `<link rel="canonical" href="https://example.com/" />`,
		CSPNonce:     "nonce-abc-123",
		StateJSON:    `{"msg":"</script><img src=x onerror=alert(1)> & test"}`,
	})
	if err != nil {
		t.Fatalf("RenderTo failed: %v", err)
	}

	rendered := out.String()
	if !strings.Contains(rendered, `<!--nghm--><app-root ngh="0"><!----><div>ok</div></app-root>`) {
		t.Fatal("hydration markers inside <app-root> were altered")
	}
	if !strings.Contains(rendered, `nonce="nonce-abc-123"`) {
		t.Fatal("CSP nonce was not spliced")
	}
	if strings.Contains(rendered, `</script><img`) {
		t.Fatal("CVE-2026-54267 JSON escaping failed to escape < and >")
	}
	if !strings.Contains(rendered, `\u003c/script\u003e`) || !strings.Contains(rendered, `\u0026`) {
		t.Fatal("expected escaped unicode sequences in ng-state")
	}
}

func TestPartitionSlabRejectsTokensInsideAppRoot(t *testing.T) {
	badHTML := []byte(`<html><body><!--nghm--><app-root><!--GO:HEAD_META--></app-root></body></html>`)
	if _, err := PartitionSlab(badHTML, nil); err == nil {
		t.Fatal("expected error when sentinel token is inside <app-root>")
	}
}

func TestMapFileAndClose(t *testing.T) {
	dir := t.TempDir()
	fp := filepath.Join(dir, "slab.html")
	content := []byte("<!--nghm--><app-root></app-root>")
	if err := os.WriteFile(fp, content, 0o600); err != nil {
		t.Fatal(err)
	}

	mapped, err := MapFile(fp)
	if err != nil {
		t.Fatalf("MapFile failed: %v", err)
	}
	if !bytes.Equal(mapped.Data, content) {
		t.Fatalf("unexpected mapped bytes: %q", mapped.Data)
	}
	if err := mapped.Close(); err != nil {
		t.Fatalf("Close failed: %v", err)
	}
}
