package slab

import (
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"io"
	"strings"
	"sync"
	"unsafe"
)

const (
	TokenHeadMeta    = "<!--GO:HEAD_META-->"
	TokenCSPNonce    = "<!--GO:CSP_NONCE-->"
	TokenStateInject = "<!--GO:STATE_INJECT-->"
)

type tokenKind uint8

const (
	tokenLiteral tokenKind = iota
	tokenHeadMeta
	tokenCSPNonce
	tokenStateInject
)

type segment struct {
	kind tokenKind
	raw  []byte
}

// TemplateSlab represents an immutable pre-rendered Angular SSR slab partitioned
// strictly around Go-owned sentinel tokens outside <app-root>.
type TemplateSlab struct {
	source   *MappedFile
	segments []segment
	etag     string
	pool     *sync.Pool
}

// SplicePayload holds per-request values spliced into the immutable slab segments.
type SplicePayload struct {
	HeadMetaHTML string
	CSPNonce     string
	StateJSON    string
}

var (
	errMissingAppRoot = errors.New("slab missing <app-root> boundary")
	errTokenInAppRoot = errors.New("sentinel token forbidden inside <app-root> hydration boundary")
	errMissingNGHM    = errors.New("slab missing Angular <!--nghm--> hydration integrity marker")
)

// unsafeStringToBytes returns a read-only zero-copy byte slice view over s.
// Callers MUST NOT mutate the returned slice.
func unsafeStringToBytes(s string) []byte {
	if len(s) == 0 {
		return nil
	}
	return unsafe.Slice(unsafe.StringData(s), len(s))
}

// PartitionSlab validates hydration boundaries and splits rawHTML into immutable segments.
func PartitionSlab(rawHTML []byte, mapped *MappedFile) (*TemplateSlab, error) {
	appStart := bytes.Index(rawHTML, []byte("<app-root"))
	appEnd := bytes.Index(rawHTML, []byte("</app-root>"))
	if appStart < 0 || appEnd <= appStart {
		return nil, errMissingAppRoot
	}
	if !bytes.Contains(rawHTML, []byte("<!--nghm-->")) {
		return nil, errMissingNGHM
	}

	appBody := rawHTML[appStart:appEnd]
	for _, tok := range []string{TokenHeadMeta, TokenCSPNonce, TokenStateInject} {
		if bytes.Contains(appBody, []byte(tok)) {
			return nil, fmt.Errorf("%w: %s", errTokenInAppRoot, tok)
		}
	}

	segments := make([]segment, 0, 12)
	cursor := 0
	for cursor < len(rawHTML) {
		nextIdx, kind, tokLen := findNextToken(rawHTML[cursor:])
		if nextIdx < 0 {
			segments = append(segments, segment{kind: tokenLiteral, raw: rawHTML[cursor:]})
			break
		}
		if nextIdx > 0 {
			segments = append(segments, segment{kind: tokenLiteral, raw: rawHTML[cursor : cursor+nextIdx]})
		}
		segments = append(segments, segment{kind: kind})
		cursor += nextIdx + tokLen
	}

	sum := sha256.Sum256(rawHTML)
	etag := `"` + hex.EncodeToString(sum[:12]) + `"`

	estCap := len(rawHTML) + 2048
	pool := &sync.Pool{
		New: func() any {
			buf := new(bytes.Buffer)
			buf.Grow(estCap)
			return buf
		},
	}

	return &TemplateSlab{
		source:   mapped,
		segments: segments,
		etag:     etag,
		pool:     pool,
	}, nil
}

func findNextToken(data []byte) (idx int, kind tokenKind, length int) {
	candidates := []struct {
		token []byte
		kind  tokenKind
	}{
		{[]byte(TokenHeadMeta), tokenHeadMeta},
		{[]byte(TokenCSPNonce), tokenCSPNonce},
		{[]byte(TokenStateInject), tokenStateInject},
	}

	bestIdx := -1
	var bestKind tokenKind
	bestLen := 0

	for _, c := range candidates {
		pos := bytes.Index(data, c.token)
		if pos >= 0 && (bestIdx < 0 || pos < bestIdx) {
			bestIdx = pos
			bestKind = c.kind
			bestLen = len(c.token)
		}
	}

	return bestIdx, bestKind, bestLen
}

// EscapeScriptJSON escapes <, >, and & to neutralize DOM-clobbering / </script> breakout (CVE-2026-54267).
// Avoids allocating a new string when none of the escaped characters are present.
func EscapeScriptJSON(rawJSON string) string {
	if !strings.ContainsAny(rawJSON, "<>&\u2028\u2029") {
		return rawJSON
	}
	replacer := strings.NewReplacer(
		"<", `\u003c`,
		">", `\u003e`,
		"&", `\u0026`,
		"\u2028", `\u2028`,
		"\u2029", `\u2029`,
	)
	return replacer.Replace(rawJSON)
}

// ETag returns the pre-computed strong ETag derived from the immutable slab bytes.
func (s *TemplateSlab) ETag() string {
	return s.etag
}

// RenderTo writes the spliced HTML document into dst using a pooled bytes.Buffer
// and zero-copy unsafe read-only byte slice views.
func (s *TemplateSlab) RenderTo(dst io.Writer, p SplicePayload) error {
	buf := s.pool.Get().(*bytes.Buffer)
	buf.Reset()
	defer s.pool.Put(buf)

	escapedState := EscapeScriptJSON(p.StateJSON)
	headBytes := unsafeStringToBytes(p.HeadMetaHTML)
	nonceBytes := unsafeStringToBytes(p.CSPNonce)
	stateBytes := unsafeStringToBytes(escapedState)

	for _, seg := range s.segments {
		switch seg.kind {
		case tokenLiteral:
			buf.Write(seg.raw)
		case tokenHeadMeta:
			buf.Write(headBytes)
		case tokenCSPNonce:
			buf.Write(nonceBytes)
		case tokenStateInject:
			buf.Write(stateBytes)
		}
	}

	_, err := buf.WriteTo(dst)
	return err
}

// Close releases any underlying memory-mapped file handle.
func (s *TemplateSlab) Close() error {
	if s.source != nil {
		return s.source.Close()
	}
	return nil
}
