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
	Path        string
	Title       string
	Description string
	SchemaType  string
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

// BuildHeadMetaHTML constructs the canonical <link> and nonce-tagged JSON-LD <script>.
func BuildHeadMetaHTML(meta RouteMeta, canonicalURL, nonce string) string {
	schema := map[string]any{
		"@context":    "https://schema.org",
		"@type":       meta.SchemaType,
		"name":        meta.Title,
		"description": meta.Description,
		"url":         canonicalURL,
	}
	if meta.SchemaType == "SoftwareApplication" {
		schema["applicationCategory"] = "DeveloperApplication"
		schema["operatingSystem"] = "Linux, macOS, Windows"
	}

	rawJSON, _ := json.Marshal(schema)
	safeJSON := strings.NewReplacer("<", `\u003c`, ">", `\u003e`, "&", `\u0026`).Replace(string(rawJSON))

	var b strings.Builder
	b.Grow(len(canonicalURL) + len(safeJSON) + 128)
	b.WriteString(`<link rel="canonical" href="`)
	b.WriteString(escapeAttr(canonicalURL))
	b.WriteString(`" />`)
	b.WriteString(`<script type="application/ld+json" nonce="`)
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
