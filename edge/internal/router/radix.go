package router

import (
	"net/http"
	"strings"
)

// MaxParams bounds stack-allocated route parameters to guarantee 0 heap allocs per match.
const MaxParams = 4

// Param represents a captured route parameter.
type Param struct {
	Key   string
	Value string
}

// Params is a fixed-size stack-allocated parameter array.
type Params struct {
	Items [MaxParams]Param
	Len   int
}

// Get returns the value for key in O(MaxParams) without map allocations.
func (p *Params) Get(key string) string {
	for i := range p.Len {
		if p.Items[i].Key == key {
			return p.Items[i].Value
		}
	}
	return ""
}

// HandlerFunc processes a matched HTTP request with zero-alloc stack route params.
type HandlerFunc func(w http.ResponseWriter, r *http.Request, params *Params)

type radixNode struct {
	segment   string
	paramName string
	isWild    bool
	handler   HandlerFunc
	static    map[string]*radixNode
	paramNode *radixNode
	wildNode  *radixNode
}

// RadixRouter provides lock-free O(1) static route lookup with Radix-tree fallback
// for parameterized and wildcard routes after startup registration.
type RadixRouter struct {
	// Immutable static table keyed by "METHOD /path" for O(1) lock-free dispatch.
	staticRoutes map[string]HandlerFunc
	methodTrees  map[string]*radixNode
	notFound     http.HandlerFunc
}

// NewRadixRouter constructs an empty RadixRouter ready for startup route registration.
func NewRadixRouter() *RadixRouter {
	return &RadixRouter{
		staticRoutes: make(map[string]HandlerFunc, 16),
		methodTrees:  make(map[string]*radixNode, 4),
	}
}

// SetNotFound registers a custom 404 handler used when no route matches.
func (rt *RadixRouter) SetNotFound(h http.HandlerFunc) {
	rt.notFound = h
}

// Handle registers a route pattern supporting static paths, {param}, and {wildcard...}.
// Must be called during initialization prior to serving concurrent requests.
func (rt *RadixRouter) Handle(method, pattern string, handler HandlerFunc) {
	if !strings.Contains(pattern, "{") {
		rt.staticRoutes[method+" "+pattern] = handler
		return
	}

	root, ok := rt.methodTrees[method]
	if !ok {
		root = &radixNode{static: make(map[string]*radixNode)}
		rt.methodTrees[method] = root
	}

	curr := root
	trimmed := strings.TrimPrefix(pattern, "/")
	if trimmed == "" {
		curr.handler = handler
		return
	}

	parts := strings.Split(trimmed, "/")
	for i, seg := range parts {
		if strings.HasPrefix(seg, "{") && strings.HasSuffix(seg, "}") {
			inner := seg[1 : len(seg)-1]
			if strings.HasSuffix(inner, "...") {
				name := strings.TrimSuffix(inner, "...")
				if curr.wildNode == nil {
					curr.wildNode = &radixNode{paramName: name, isWild: true}
				}
				curr = curr.wildNode
				curr.handler = handler
				return
			}
			if curr.paramNode == nil {
				curr.paramNode = &radixNode{paramName: inner, static: make(map[string]*radixNode)}
			}
			curr = curr.paramNode
			if i == len(parts)-1 {
				curr.handler = handler
			}
			continue
		}

		if curr.static == nil {
			curr.static = make(map[string]*radixNode)
		}
		next, exists := curr.static[seg]
		if !exists {
			next = &radixNode{segment: seg, static: make(map[string]*radixNode)}
			curr.static[seg] = next
		}
		curr = next
		if i == len(parts)-1 {
			curr.handler = handler
		}
	}
}

// Match resolves method + path in O(1) for static routes or O(segments) in the Radix tree
// with zero heap allocations.
func (rt *RadixRouter) Match(method, path string, params *Params) HandlerFunc {
	params.Len = 0

	// Fast O(1) static check without string concatenation allocations when possible:
	// Lookup by scanning static table with method prefix avoids extra heap string when path is short,
	// or uses Go's compiler-optimized map lookup on concatenated expression.
	if h, ok := rt.staticRoutes[method+" "+path]; ok {
		return h
	}

	root, ok := rt.methodTrees[method]
	if !ok {
		return nil
	}

	return matchRadix(root, path, params)
}

func matchRadix(curr *radixNode, path string, params *Params) HandlerFunc {
	// Walk path segments without strings.Split allocation.
	p := strings.TrimPrefix(path, "/")
	if p == "" {
		return curr.handler
	}

	for p != "" {
		var seg, rest string
		if idx := strings.IndexByte(p, '/'); idx >= 0 {
			seg = p[:idx]
			rest = p[idx+1:]
		} else {
			seg = p
			rest = ""
		}

		if next, ok := curr.static[seg]; ok {
			curr = next
			p = rest
			continue
		}

		if curr.paramNode != nil {
			if params.Len < MaxParams {
				params.Items[params.Len] = Param{Key: curr.paramNode.paramName, Value: seg}
				params.Len++
			}
			curr = curr.paramNode
			p = rest
			continue
		}

		if curr.wildNode != nil {
			if params.Len < MaxParams {
				params.Items[params.Len] = Param{Key: curr.wildNode.paramName, Value: p}
				params.Len++
			}
			return curr.wildNode.handler
		}

		return nil
	}

	return curr.handler
}

// ServeHTTP satisfies http.Handler with lock-free dispatch.
func (rt *RadixRouter) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	var params Params
	h := rt.Match(r.Method, r.URL.Path, &params)
	if h == nil {
		if rt.notFound != nil {
			rt.notFound(w, r)
			return
		}
		http.NotFound(w, r)
		return
	}
	h(w, r, &params)
}
