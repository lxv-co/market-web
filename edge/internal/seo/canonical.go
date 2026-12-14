package seo

import (
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"errors"
	"net/url"
	"strings"
)

var (
	ErrUntrustedHost = errors.New("untrusted host header rejected")
	ErrInvalidSig    = errors.New("invalid canonical hmac signature")
)

var trackingParams = map[string]struct{}{
	"utm_source":   {},
	"utm_medium":   {},
	"utm_campaign": {},
	"utm_term":     {},
	"utm_content":  {},
	"gclid":        {},
	"fbclid":       {},
	"mc_cid":       {},
	"mc_eid":       {},
}

// RouteMeta holds context-aware SEO and JSON-LD metadata for a route.
type RouteMeta struct {
	Path          string
	Title         string
	Description   string
	SchemaType    string
	Image         string
	DatePublished string
	DateModified  string
}

// CanonicalEngine prevents Host/X-Forwarded-Host poisoning and signs verified canonical URLs.
type CanonicalEngine struct {
	primaryOrigin string
	allowedHosts  map[string]struct{}
	hmacKey       []byte
}

func NewCanonicalEngine(primaryOrigin string, allowedHosts []string, hmacKey []byte) (*CanonicalEngine, error) {
	u, err := url.Parse(primaryOrigin)
	if err != nil || u.Scheme == "" || u.Host == "" {
		return nil, errors.New("primaryOrigin must be a valid absolute origin")
	}

	hostMap := make(map[string]struct{}, len(allowedHosts)+1)
	hostMap[strings.ToLower(u.Host)] = struct{}{}
	for _, h := range allowedHosts {
		if trimmed := strings.ToLower(strings.TrimSpace(h)); trimmed != "" {
			hostMap[trimmed] = struct{}{}
		}
	}

	keyCopy := make([]byte, len(hmacKey))
	copy(keyCopy, hmacKey)

	return &CanonicalEngine{
		primaryOrigin: strings.TrimRight(primaryOrigin, "/"),
		allowedHosts:  hostMap,
		hmacKey:       keyCopy,
	}, nil
}

// VerifyAndNormalize rejects forged hosts, strips tracking params, and emits an HMAC-SHA256 signature.
func (e *CanonicalEngine) VerifyAndNormalize(requestHost, forwardedHost, rawPath, rawQuery string) (canonicalURL string, sig string, err error) {
	candidate := strings.ToLower(strings.TrimSpace(requestHost))
	if candidate == "" {
		return "", "", ErrUntrustedHost
	}
	if _, ok := e.allowedHosts[candidate]; !ok {
		return "", "", ErrUntrustedHost
	}
	if fwd := strings.ToLower(strings.TrimSpace(forwardedHost)); fwd != "" {
		if _, ok := e.allowedHosts[fwd]; !ok {
			return "", "", ErrUntrustedHost
		}
	}

	cleanPath := "/" + strings.TrimLeft(rawPath, "/")
	if cleanPath != "/" {
		cleanPath = strings.TrimRight(cleanPath, "/")
	}

	q, _ := url.ParseQuery(rawQuery)
	for param := range q {
		if _, drop := trackingParams[strings.ToLower(param)]; drop {
			q.Del(param)
		}
	}

	canonicalURL = e.primaryOrigin + cleanPath
	if encoded := q.Encode(); encoded != "" {
		canonicalURL += "?" + encoded
	}

	sig = e.Sign(canonicalURL)
	return canonicalURL, sig, nil
}

func (e *CanonicalEngine) Sign(canonicalURL string) string {
	mac := hmac.New(sha256.New, e.hmacKey)
	mac.Write([]byte(canonicalURL))
	return hex.EncodeToString(mac.Sum(nil))
}

func (e *CanonicalEngine) VerifySignature(canonicalURL, signatureHex string) bool {
	expected := e.Sign(canonicalURL)
	return hmac.Equal([]byte(expected), []byte(signatureHex))
}

// BuildHeadMetaHTML constructs the canonical <link>, hreflang alternates, and nonce-tagged JSON-LD <script>.
func BuildHeadMetaHTML(meta RouteMeta, canonicalURL, nonce string) string {
	baseURL := canonicalURL
	if qIdx := strings.IndexByte(baseURL, '?'); qIdx >= 0 {
		baseURL = baseURL[:qIdx]
	}

	origin := baseURL
	if parsed, err := url.Parse(baseURL); err == nil && parsed.Scheme != "" && parsed.Host != "" {
		origin = parsed.Scheme + "://" + parsed.Host
	}

	imageURL := origin + "/assets/hero_sovereign_architecture_1795349681508-1376w.webp"
	if meta.Image != "" {
		if strings.HasPrefix(meta.Image, "http") {
			imageURL = meta.Image
		} else {
			imageURL = origin + "/" + strings.TrimLeft(meta.Image, "/")
		}
	}

	schemaType := meta.SchemaType
	if schemaType == "" {
		schemaType = "WebPage"
	}

	orgID := origin + "/#organization"
	primaryNode := map[string]any{
		"@type":       schemaType,
		"@id":         baseURL + "#primary",
		"name":        meta.Title,
		"headline":    meta.Title,
		"description": meta.Description,
		"url":         baseURL,
		"image":       imageURL,
		"publisher":   map[string]string{"@id": orgID},
	}

	if schemaType == "TechArticle" {
		if meta.DatePublished != "" {
			primaryNode["datePublished"] = meta.DatePublished
		} else {
			primaryNode["datePublished"] = "2026-11-22"
		}
		if meta.DateModified != "" {
			primaryNode["dateModified"] = meta.DateModified
		} else {
			primaryNode["dateModified"] = "2026-12-12"
		}
		primaryNode["mainEntityOfPage"] = baseURL
		primaryNode["author"] = map[string]string{"@id": orgID}
	}

	graph := map[string]any{
		"@context": "https://schema.org",
		"@graph": []any{
			map[string]any{
				"@type":         "Organization",
				"@id":           orgID,
				"name":          "LXV Inc.",
				"alternateName": "Λ Ξ V",
				"url":           origin,
			},
			primaryNode,
		},
	}

	rawJSON, _ := json.Marshal(graph)
	safeJSON := strings.NewReplacer("<", `\u003c`, ">", `\u003e`, "&", `\u0026`).Replace(string(rawJSON))

	alternates := []struct {
		hreflang string
		href     string
	}{
		{"en-CA", baseURL},
		{"de-DE", baseURL + "?lang=de"},
		{"es-ES", baseURL + "?lang=es"},
		{"fr-CA", baseURL + "?lang=fr"},
		{"x-default", baseURL},
	}

	var b strings.Builder
	b.Grow(len(baseURL)*6 + len(safeJSON) + 384)
	b.WriteString(`<link rel="canonical" href="`)
	b.WriteString(escapeAttr(canonicalURL))
	b.WriteString(`" />`)
	for _, alt := range alternates {
		b.WriteString(`<link rel="alternate" hreflang="`)
		b.WriteString(escapeAttr(alt.hreflang))
		b.WriteString(`" href="`)
		b.WriteString(escapeAttr(alt.href))
		b.WriteString(`" />`)
	}
	b.WriteString(`<script id="schema-org-graph" type="application/ld+json" nonce="`)
	b.WriteString(escapeAttr(nonce))
	b.WriteString(`">`)
	b.WriteString(safeJSON)
	b.WriteString(`</script>`)
	return b.String()
}

func escapeAttr(val string) string {
	return strings.NewReplacer(
		`&`, "&amp;",
		`"`, "&quot;",
		`<`, "&lt;",
		`>`, "&gt;",
	).Replace(val)
}
