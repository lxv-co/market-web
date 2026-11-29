# Sovereign AI & Autonomous Platform

Enterprise-grade **Zoneless Angular v21 SSR + Hono + Turso/LibSQL + Go 1.22+ Edge** web platform engineered for sub-300 ms First Contentful Paint (FCP), zero Cumulative Layout Shift (CLS), multi-locale SEO/Schema.org indexing, and secure lead capture with HMAC-signed webhook delivery.

---

> 📖 **Developer Documentation**: See [`DEVELOPER_GUIDE.md`](./DEVELOPER_GUIDE.md) for the complete engineering manual, [`best-practices.md`](./best-practices.md) for coding standards, [`AGENTS.md`](./AGENTS.md) for agent operating guidelines, and [`CHANGELOG.md`](./CHANGELOG.md) for release history.

---

## 1. Architecture Overview


| Layer | Technology | Responsibility |
| :--- | :--- | :--- |
| **Frontend & SSR** | Angular v21 (Zoneless, `OnPush`, Signals, Incremental Hydration) | Public landing routes (`/`, `/l/architecture`, `/l/benchmarks`, `/l/lead-studio`), multi-step consultation form, legal compliance pages (`/legal/:slug`), and dynamic JSON-LD `@graph` metadata. |
| **API & SSR Gateway** | Hono (`hono`, `@hono/node-server`) | Serves SSR HTML, static assets, `/robots.txt`, `/sitemap.xml`, `/sitemap.txt`, i18n bundles, health/metrics observability (`Server-Timing`), rate limiting, and webhook dispatch. |
| **Edge Data Store** | Turso / LibSQL (`@libsql/client`) | Stores localized copy (`locales`, `localized_content`), consultation submissions (`contact_inquiries`), audit trail (`inquiry_audit_log`), and schema version (`_schema_version`). Supports local SQLite WAL, Turso Cloud (`libsql://`), and Embedded Replicas. |
| **Static Edge Engine** | Go 1.22+ (`edge/`) & Bun (`scripts/build-edge.ts`) | Memory-mapped (`mmap`) pre-compressed Brotli/Gzip HTML slabs, O(1) Radix router, 64-shard LRFU cache, HTTP/2 `103 Early Hints`, and HMAC-SHA256 `X-Canonical-Sig` verification. |

---

## 2. Quick Start & Local Development

### Prerequisites
- **Node.js 20+** and **npm**
- **Bun 1.1+** (for server/edge test suite and pre-compression artifact builds)
- **Go 1.22+** (optional locally; required only when compiling or testing `edge/`)

### Setup

```bash
# 1. Install dependencies
npm install

# 2. Copy environment template and fill in any optional secrets locally
cp .env.example .env

# 3. Start the Angular + Hono SSR development server on http://localhost:3000
npm run dev
```

### Environment Variables (`.env.example`)

| Variable | Purpose | Default / Notes |
| :--- | :--- | :--- |
| `PORT` | Production SSR server port | `4000` (set `PORT=3000` when matching dev/CI port) |
| `APP_URL` | Public canonical origin | Derived from forwarded host if unset |
| `LIBSQL_URL` / `TURSO_DATABASE_URL` | LibSQL / Turso database URL | Defaults to `file:./data/enterprise-i18n.db` |
| `LIBSQL_AUTH_TOKEN` / `TURSO_AUTH_TOKEN` | Turso Cloud auth token | Required for remote `libsql://` or Embedded Replicas |
| `TURSO_SYNC_URL` / `LIBSQL_SYNC_URL` | Remote primary URL for Embedded Replicas | Enables automatic read-your-writes + `sync()` when paired with local `file:` URL |
| `TURSO_SYNC_INTERVAL` | Periodic replica sync interval (seconds) | `60` |
| `LEAD_WEBHOOK_URL` | Outbound CRM/Slack webhook target | Protected by SSRF private-IP / metadata checks |
| `LEAD_WEBHOOK_SECRET` | HMAC-SHA256 webhook signing secret | Generates `X-Webhook-Signature: sha256=<hex>` |
| `LEAD_WEBHOOK_ALLOWED_HOSTS` | Comma-separated domain allowlist | Empty allows any valid public HTTPS/HTTP host |
| `ADMIN_API_TOKEN` | Bearer token for `/api/admin/*` endpoints | Required for admin inquiry & metrics routes |
| `GEMINI_API_KEY` / `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` | Optional server-side LLM enrichment keys | Never exposed to the browser; deterministic fallback runs automatically if unset |

---

## 3. API Endpoints & Webhook Security

### Public & SEO Routes
- `GET /api/health` — Returns service health (`healthy` / `degraded`), `uptimeSeconds`, LibSQL connectivity/mode/latency/schemaVersion, webhook configuration status, and `Server-Timing` metrics.
- `GET /api/locales` — Lists supported enterprise locales (`en`, `de`, `es`, `fr`) with `ETag` caching.
- `GET /api/i18n/:locale` — Returns localized copy, testimonials, FAQs, and legal policy bundles with `ETag` caching.
- `POST /api/contact` — Validates consultation form fields (`name`, `email`, `company`, `message`, `consentAccepted`), applies origin guard, 32 KiB body limit, sliding-window IP rate limit (`20 req/min`), and honeypot filtering, persists to LibSQL, and forwards asynchronously to `LEAD_WEBHOOK_URL`.
- `POST /api/leads` — Structured B2B lead intake endpoint (optional message brief).
- `GET /api/contact/status?id=<receiptId>&email=<workEmail>` — Public reference ID + email status lookup.
- `GET /robots.txt`, `GET /sitemap.xml`, `GET /sitemap.txt` — Dynamic crawler directives and multi-locale `hreflang` sitemaps.

### Verifying Outbound Webhook Signatures
When `LEAD_WEBHOOK_SECRET` is configured, verify incoming webhooks by computing an HMAC-SHA256 digest over `${X-Webhook-Timestamp}.${rawJsonBody}` and comparing with `X-Webhook-Signature` (`sha256=<hex>`) in constant time.

### Protected Operator / Admin Routes
Include `Authorization: Bearer <ADMIN_API_TOKEN>`:
- `GET /api/admin/inquiries?limit=50&status=new` — Lists persisted inquiries.
- `PATCH /api/admin/inquiries/:id` — Updates inquiry status (`new` | `reviewed` | `scheduled` | `archived`) and records an atomic entry in `inquiry_audit_log`.
- `GET /api/admin/metrics?auditLimit=20` — Returns status breakdown counts, NDA request volume, schema version, and recent status audit events.
- `POST /api/admin/sync` — Triggers manual Turso Embedded Replica synchronization (`db.sync()`) when configured.

---

## 4. Verification, Testing & CI/CD

```bash
# TypeScript strict check
npm run typecheck

# Angular ESLint check
npm run lint

# Hono, Turso/LibSQL & Edge Pipeline test suite (Bun)
npm run test:server

# Production Angular SSR build & Go Edge slab pre-compression
npm run build
npm run build:edge

# Go Edge unit tests, race detector & vet (requires Go 1.22+)
cd edge && make test && make vet && make build
```

CI/CD (`.github/workflows/lighthouse.yml`) automatically runs Go tests/builds, TypeScript/ESLint/Angular production builds, Bun integration tests, and Lighthouse CI audits verifying **100** across Performance, Accessibility, Best Practices, and SEO (`FCP <= 300ms`).

---

## 5. Production Deployment

### Node.js Hono + Angular SSR Server
```bash
npm run build
PORT=3000 npm run serve:ssr:app
```

### Go Edge Binary Container (`edge/Dockerfile`)
```bash
npm run build
npm run build:edge
docker build -f edge/Dockerfile -t sovereign-edge:latest .
docker run --rm -p 8443:8443 sovereign-edge:latest
```
