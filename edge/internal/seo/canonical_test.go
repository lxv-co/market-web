package seo

import (
	"bytes"
	"compress/gzip"
	"io"
	"strings"
	"testing"
)

func TestCanonicalRejectsPoisonedHostAndStripsTracking(t *testing.T) {
	engine, err := NewCanonicalEngine("https://sovereign.example", []string{"www.sovereign.example"}, []byte("secret-hmac-key-32-bytes-minimum"))
	if err != nil {
		t.Fatal(err)
	}

	if _, _, err := engine.VerifyAndNormalize("evil.attacker.com", "", "/l/architecture", ""); err == nil {
		t.Fatal("expected untrusted Host header to fail")
	}
	if _, _, err := engine.VerifyAndNormalize("sovereign.example", "evil.attacker.com", "/", ""); err == nil {
		t.Fatal("expected untrusted X-Forwarded-Host header to fail")
	}

	url, sig, err := engine.VerifyAndNormalize("sovereign.example", "", "/l/architecture/", "utm_source=x&fbclid=y&tier=pro")
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if url != "https://sovereign.example/l/architecture?tier=pro" {
		t.Fatalf("unexpected normalized canonical URL: %s", url)
	}
	if !engine.VerifySignature(url, sig) {
		t.Fatal("HMAC canonical verification failed")
	}
}

func TestSitemapAtomicSnapshotSwap(t *testing.T) {
	store, err := NewSitemapStore("https://sovereign.example", []SitemapEntry{
		{Loc: "https://sovereign.example/", Priority: "1.0"},
	})
	if err != nil {
		t.Fatal(err)
	}

	snap := store.Snapshot()
	if !strings.Contains(string(snap.RawXML), "<loc>https://sovereign.example/</loc>") {
		t.Fatal("missing root URL in sitemap XML")
	}

	gzReader, err := gzip.NewReader(bytes.NewReader(snap.GzipXML))
	if err != nil {
		t.Fatal(err)
	}
	defer gzReader.Close()
	unzipped, err := io.ReadAll(gzReader)
	if err != nil {
		t.Fatal(err)
	}
	if !bytes.Equal(unzipped, snap.RawXML) {
		t.Fatal("gzip sitemap bytes did not match raw XML")
	}
}
