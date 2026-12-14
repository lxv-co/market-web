package seo

import (
	"bytes"
	"compress/gzip"
	"strings"
	"sync/atomic"
	"time"
)

// SitemapAlternate represents a multilingual hreflang alternate link.
type SitemapAlternate struct {
	HrefLang string
	Href     string
}

// SitemapEntry defines an indexable route emitted in /sitemap.xml.
type SitemapEntry struct {
	Loc        string
	LastMod    string
	ChangeFreq string
	Priority   string
	Alternates []SitemapAlternate
	Images     []string
}

// SitemapSnapshot is an immutable pre-compressed snapshot stored in RAM.
type SitemapSnapshot struct {
	RawXML  []byte
	GzipXML []byte
	RawTXT  []byte
	Robots  []byte
	BuiltAt time.Time
}

// SitemapStore provides lock-free reads via atomic.Pointer[SitemapSnapshot].
type SitemapStore struct {
	current atomic.Pointer[SitemapSnapshot]
}

func NewSitemapStore(origin string, entries []SitemapEntry) (*SitemapStore, error) {
	store := &SitemapStore{}
	if err := store.Rebuild(origin, entries); err != nil {
		return nil, err
	}
	return store, nil
}

// Rebuild constructs fresh XML and gzip buffers on the heap and swaps the pointer atomically.
func (s *SitemapStore) Rebuild(origin string, entries []SitemapEntry) error {
	var xmlBuf bytes.Buffer
	var txtBuf bytes.Buffer
	xmlBuf.Grow(512 + len(entries)*320)
	xmlBuf.WriteString(`<?xml version="1.0" encoding="UTF-8"?>`)
	xmlBuf.WriteString(`<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">`)
	for _, entry := range entries {
		txtBuf.WriteString(entry.Loc)
		txtBuf.WriteByte('\n')

		xmlBuf.WriteString("<url>")
		xmlBuf.WriteString("<loc>")
		xmlBuf.WriteString(escapeXML(entry.Loc))
		xmlBuf.WriteString("</loc>")
		if entry.LastMod != "" {
			xmlBuf.WriteString("<lastmod>")
			xmlBuf.WriteString(escapeXML(entry.LastMod))
			xmlBuf.WriteString("</lastmod>")
		}
		if entry.ChangeFreq != "" {
			xmlBuf.WriteString("<changefreq>")
			xmlBuf.WriteString(escapeXML(entry.ChangeFreq))
			xmlBuf.WriteString("</changefreq>")
		}
		if entry.Priority != "" {
			xmlBuf.WriteString("<priority>")
			xmlBuf.WriteString(escapeXML(entry.Priority))
			xmlBuf.WriteString("</priority>")
		}
		for _, alt := range entry.Alternates {
			xmlBuf.WriteString(`<xhtml:link rel="alternate" hreflang="`)
			xmlBuf.WriteString(escapeXML(alt.HrefLang))
			xmlBuf.WriteString(`" href="`)
			xmlBuf.WriteString(escapeXML(alt.Href))
			xmlBuf.WriteString(`" />`)
		}
		for _, img := range entry.Images {
			xmlBuf.WriteString("<image:image><image:loc>")
			xmlBuf.WriteString(escapeXML(img))
			xmlBuf.WriteString("</image:loc></image:image>")
		}
		xmlBuf.WriteString("</url>")
	}
	xmlBuf.WriteString("</urlset>")

	rawBytes := xmlBuf.Bytes()

	var gzBuf bytes.Buffer
	gz, err := gzip.NewWriterLevel(&gzBuf, gzip.BestCompression)
	if err != nil {
		return err
	}
	if _, err := gz.Write(rawBytes); err != nil {
		_ = gz.Close()
		return err
	}
	if err := gz.Close(); err != nil {
		return err
	}

	cleanOrigin := strings.TrimRight(origin, "/")
	robots := []byte(strings.Join([]string{
		"User-agent: *",
		"Allow: /",
		"Disallow: /api/",
		"Disallow: /assets/aistudio/",
		"Sitemap: " + cleanOrigin + "/sitemap.xml",
		"Sitemap: " + cleanOrigin + "/sitemap.txt",
		"",
	}, "\n"))

	snap := &SitemapSnapshot{
		RawXML:  rawBytes,
		GzipXML: gzBuf.Bytes(),
		RawTXT:  txtBuf.Bytes(),
		Robots:  robots,
		BuiltAt: time.Now().UTC(),
	}
	s.current.Store(snap)
	return nil
}

// Snapshot returns the current immutable snapshot lock-free.
func (s *SitemapStore) Snapshot() *SitemapSnapshot {
	return s.current.Load()
}

func escapeXML(v string) string {
	return strings.NewReplacer(
		"&", "&amp;",
		"<", "&lt;",
		">", "&gt;",
		`"`, "&quot;",
		"'", "&apos;",
	).Replace(v)
}
