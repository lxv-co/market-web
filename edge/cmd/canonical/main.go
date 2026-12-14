package main

import (
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"net/http"
	"net/url"
	"os"
	"strings"
)

// CanonicalSigMiddleware generates and verifies HMAC-SHA256 signatures for canonical URLs.
func CanonicalSigMiddleware(secretKey []byte, allowlist []string) func(http.Handler) http.Handler {
	allowMap := make(map[string]bool)
	for _, pattern := range allowlist {
		allowMap[strings.ToLower(strings.TrimSpace(pattern))] = true
	}

	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			// 1. Normalize request path (lowercase, trim trailing slashes unless root)
			path := r.URL.Path
			if path == "" {
				path = "/"
			}
			if path != "/" {
				path = strings.TrimRight(path, "/")
			}
			path = strings.ToLower(path)

			// 2. Validate against allowlist
			allowed := false
			if allowMap["*"] {
				allowed = true
			} else if allowMap[path] {
				allowed = true
			} else {
				// Check prefix/wildcard patterns e.g. "/api/*"
				for pattern := range allowMap {
					if strings.HasSuffix(pattern, "/*") {
						prefix := strings.TrimSuffix(pattern, "/*")
						if path == prefix || strings.HasPrefix(path, prefix+"/") {
							allowed = true
							break
						}
					}
				}
			}

			if !allowed {
				http.Error(w, "Forbidden: Path not allowed for canonical signature", http.StatusForbidden)
				return
			}

			// 3. Construct canonical representation (Method + Path + RawQuery)
			canonicalURL := fmt.Sprintf("%s:%s", strings.ToUpper(r.Method), path)
			if r.URL.RawQuery != "" {
				// Sort query params for deterministic signature
				values, err := url.ParseQuery(r.URL.RawQuery)
				if err == nil {
					canonicalURL += "?" + values.Encode()
				} else {
					canonicalURL += "?" + r.URL.RawQuery
				}
			}

			// 4. Generate HMAC-SHA256 signature
			mac := hmac.New(sha256.New, secretKey)
			mac.Write([]byte(canonicalURL))
			sig := hex.EncodeToString(mac.Sum(nil))

			// 5. Inject result into 'X-Canonical-Sig' header
			w.Header().Set("X-Canonical-Sig", sig)

			next.ServeHTTP(w, r)
		})
	}
}

func main() {
	mux := http.NewServeMux()
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
		w.Write([]byte("OK"))
	})

	var secret []byte
	if envKey := strings.TrimSpace(os.Getenv("CANONICAL_HMAC_KEY")); len(envKey) >= 32 {
		sum := sha256.Sum256([]byte(envKey))
		secret = sum[:]
	} else {
		if strings.EqualFold(os.Getenv("APP_ENV"), "production") || strings.EqualFold(os.Getenv("NODE_ENV"), "production") {
			panic("CANONICAL_HMAC_KEY must be set (>= 32 chars) in production")
		}
		var devBuf [32]byte
		if _, err := rand.Read(devBuf[:]); err != nil {
			panic(err)
		}
		secret = devBuf[:]
	}
	allowlist := []string{"/", "/l/*", "/legal/*", "/sitemap"}

	handler := CanonicalSigMiddleware(secret, allowlist)(mux)

	fmt.Println("Starting Go Canonical Sig server on :8080...")
	if err := http.ListenAndServe(":8080", handler); err != nil {
		panic(err)
	}
}
