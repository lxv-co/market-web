package httpedge

import (
	"compress/gzip"
	"context"
	"crypto/rand"
	"encoding/base64"
	"io"
	"log/slog"
	"net/http"
	"runtime/debug"
	"strings"
	"sync"
	"time"
)

var gzipWriterPool = sync.Pool{
	New: func() any {
		w, _ := gzip.NewWriterLevel(io.Discard, gzip.BestSpeed)
		return w
	},
}

// GenerateNonce creates a 128-bit cryptographically random base64 CSP nonce.
func GenerateNonce() (string, error) {
	var raw [16]byte
	if _, err := rand.Read(raw[:]); err != nil {
		return "", err
	}
	return base64.RawStdEncoding.EncodeToString(raw[:]), nil
}

// ApplySecurityHeaders sets HSTS, nonce CSP + Trusted Types, COOP, and Permissions-Policy.
func ApplySecurityHeaders(h http.Header, nonce string, isHTML bool) {
	h.Set("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload")
	h.Set("X-Frame-Options", "DENY")
	h.Set("X-Content-Type-Options", "nosniff")
	h.Set("Cross-Origin-Opener-Policy", "same-origin")
	h.Set("Referrer-Policy", "strict-origin-when-cross-origin")
	h.Set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=()")

	if isHTML && nonce != "" {
		csp := strings.Join([]string{
			"default-src 'self'",
			"script-src 'nonce-" + nonce + "' 'strict-dynamic'",
			"style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
			"img-src 'self' data: https:",
			"font-src 'self' https://fonts.gstatic.com data:",
			"connect-src 'self'",
			"object-src 'none'",
			"base-uri 'none'",
			"frame-ancestors 'none'",
			"require-trusted-types-for 'script'",
			"trusted-types angular angular#bundler default",
		}, "; ")
		h.Set("Content-Security-Policy", csp)
	}
}

// RecoverMiddleware prevents goroutine crashes from taking down the edge process,
// logging structured panic telemetry while returning a clean 500 error.
func RecoverMiddleware(logger *slog.Logger, next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		defer func() {
			if rec := recover(); rec != nil {
				if logger != nil {
					logger.ErrorContext(r.Context(), "recovered HTTP handler panic",
						slog.Any("panic", rec),
						slog.String("method", r.Method),
						slog.String("path", r.URL.Path),
						slog.String("stack", string(debug.Stack())),
					)
				}
				http.Error(w, "Internal Server Error", http.StatusInternalServerError)
			}
		}()
		next.ServeHTTP(w, r)
	})
}

// DeadlineMiddleware attaches a per-request deadline to r.Context() for cancellation propagation.
func DeadlineMiddleware(timeout time.Duration, next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		ctx, cancel := context.WithTimeout(r.Context(), timeout)
		defer cancel()
		next.ServeHTTP(w, r.WithContext(ctx))
	})
}

// NegotiateEncoding selects the highest-priority encoding accepted by the client.
func NegotiateEncoding(acceptEncoding string, hasBrotli, hasGzip bool) string {
	ae := strings.ToLower(acceptEncoding)
	if hasBrotli && strings.Contains(ae, "br") {
		return "br"
	}
	if hasGzip && strings.Contains(ae, "gzip") {
		return "gzip"
	}
	return ""
}

// GzipResponseWriter streams dynamic spliced HTML through a pooled BestSpeed gzip.Writer.
type GzipResponseWriter struct {
	http.ResponseWriter
	gz *gzip.Writer
}

func NewGzipResponseWriter(w http.ResponseWriter) *GzipResponseWriter {
	gz := gzipWriterPool.Get().(*gzip.Writer)
	gz.Reset(w)
	w.Header().Set("Content-Encoding", "gzip")
	w.Header().Add("Vary", "Accept-Encoding")
	w.Header().Del("Content-Length")
	return &GzipResponseWriter{ResponseWriter: w, gz: gz}
}

func (g *GzipResponseWriter) Write(p []byte) (int, error) {
	return g.gz.Write(p)
}

func (g *GzipResponseWriter) Close() error {
	err := g.gz.Close()
	g.gz.Reset(io.Discard)
	gzipWriterPool.Put(g.gz)
	return err
}
