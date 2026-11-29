# LXV Inc. Sovereign Clean Infrastructure Platform — Developer Guide

> **Enterprise Zoneless Angular v21 SSR · Hono HTTP Engine · Turso / LibSQL Edge Store · Go 1.22+ Edge Gateway**

---

## 1. System Architecture Overview

The platform is engineered as a high-performance, defense-secure, distributed web application delivering sub-300 ms First Contentful Paint (FCP), zero Cumulative Layout Shift (CLS), and multi-locale SEO/Schema.org indexing.

```
                                [ Public Internet / TLS Request ]
                                                │
                                                ▼
                                   [ Go Edge Gateway (:8080) ]
                                (edge/cmd/server/main.go)
                                    ├── Radix Tree Router (Zero Alloc)
                                    ├── 64-Shard LRFU In-Memory Cache
                                    └── Zero-Copy HTML Slab Splicer
                                                │
                     ┌──────────────────────────┴──────────────────────────┐
                     │ (Static Assets & Slabs)                             │ (API & SSR Fallback)
                     ▼                                                     ▼
           [ Pre-Compressed Assets ]                             [ Node/Bun SSR Server (:4000) ]
          (.br / .gz generated via                              (src/server.ts + enterprise-api.ts)
           scripts/build-edge.ts)                                          ├── Angular v21 Zoneless SSR
                                                                           ├── Hono Middleware & Security
                                                                           └── Environment Validator (FIPS-140-2)
                                                                                   │
                                                                                   ▼
                                                                        [ Turso / LibSQL Database ]
                                                                       (Local SQLite / Cloud / Replicas)
```

### Core Technology Stack

| Domain | Technology | Key Patterns & Packages |
| :--- | :--- | :--- |
| **Frontend Framework** | Angular v21 (Zoneless) | Signals (`signal`, `computed`), `OnPush`, `@defer` incremental hydration, Reactive Forms only. |
| **Design System** | Roman Glassmorphism | Comfortaa (Headings) + Lexend Deca (Body), Tabler Icons, Tailwind CSS v4 tokens. |
| **API & SSR Server** | Hono v4 (`@hono/node-server`) | `timing()`, `etag()`, `secureHeaders()`, body-limit, sliding-window rate limiting. |
| **Edge Storage** | LibSQL / Turso (`@libsql/client`) | Parameterized queries, schema migrations (`_schema_version`), audit trail, embedded replicas. |
| **Edge Static Gateway** | Go 1.22+ (`edge/`) | Zero-alloc Radix router, 64-shard LRFU cache, POSIX `mmap` slab splicer, worker pool. |
| **Build & Pre-Compress**| Bun (`scripts/build-edge.ts`) | Tree-shaken ESM partial resume binary, Brotli (quality 11) & Gzip compression. |
| **Configuration** | Strict Environment Validator | `src/server/env-validator.ts` enforcing FIPS-140-2, HTTPS, and minimum secret entropy. |

---

## 2. Directory Structure & Modular Organization

All source files adhere strictly to **kebab-case** and domain-sorted single-responsibility modular architecture:

```
├── .agents/                      # Agent instruction skills
├── edge/                         # Go 1.22+ High-Performance Edge Gateway
│   ├── cmd/
│   │   ├── canonical/            # Canonical URL generation & verification binary
│   │   └── server/               # HTTP edge reverse-proxy server entry point
│   ├── internal/
│   │   ├── cache/                # 64-shard LRFU cache with lambda decay
│   │   ├── httpedge/             # HTTP router, middleware, and reverse proxy
│   │   ├── pipeline/             # Fan-out / Fan-in concurrent worker pool
│   │   ├── router/               # Zero-allocation Radix tree router
│   │   ├── seo/                  # Dynamic sitemap & canonical tag generators
│   │   └── slab/                 # Zero-copy HTML slab splicer with mmap support
│   ├── Dockerfile                # Multi-stage scratch/alpine container profile
│   └── Makefile                  # Build, test, benchmark, and lint targets
├── public/                       # Static public assets (manifest, sw.js, robots.txt)
├── scripts/                      # Build automation & edge pre-compression scripts
│   └── build-edge.ts             # Bun ESM bundling & pre-compression pipeline
├── src/
│   ├── app/                      # Angular v21 Zoneless Frontend Application
│   │   ├── components/           # Reusable UI domain components (kebab-case)
│   │   │   ├── cookie-consent-bar.ts
│   │   │   ├── error-boundary-banner.ts
│   │   │   ├── faq-section.ts
│   │   │   ├── footer-bar.ts
│   │   │   ├── lead-capture.ts
│   │   │   ├── testimonial-slider.ts
│   │   │   ├── top-nav.ts
│   │   │   └── value-proposition.ts
│   │   ├── core/                 # Core domain services, state stores, and models
│   │   │   ├── default-i18n.data.ts
│   │   │   ├── enterprise-i18n.model.ts
│   │   │   ├── landing-route-state.store.ts
│   │   │   ├── lead-bot.service.ts
│   │   │   ├── locale.store.ts
│   │   │   ├── partial-resume.protocol.ts
│   │   │   ├── seo-meta.service.ts
│   │   │   └── structured-data.service.ts
│   │   ├── pages/                # Route view containers
│   │   │   ├── landing-home-page.ts
│   │   │   ├── legal-page.ts
│   │   │   └── sitemap-page.ts
│   │   ├── app.config.ts         # Browser application configuration
│   │   ├── app.config.server.ts  # Server SSR application configuration
│   │   ├── app.routes.ts         # Client routing table
│   │   ├── app.routes.server.ts  # Server rendering route metadata
│   │   └── app.ts                # Root application component
│   ├── server/                   # Hono HTTP Backend & LibSQL Integration
│   │   ├── enterprise-api.ts     # Hono enterprise router & route definitions
│   │   ├── env-validator.ts      # Strict environment & FIPS validation module
│   │   ├── lead-service.ts       # Lead sanitization, HMAC webhook dispatch, audit
│   │   ├── libsql-i18n.ts        # Database schema, migrations, rate limiting & i18n
│   │   └── rate-limiter.ts       # Sliding-window IP rate limiter
│   ├── main.ts                   # Client browser bootstrap
│   ├── main.server.ts            # SSR server bootstrap with BootstrapContext
│   └── server.ts                 # Full-stack Node/Hono server entry point
├── tests/                        # Bun integration test suites
│   ├── edge-pipeline.test.ts     # Edge slab splicing & partial resume tests
│   ├── env-validator.test.ts     # Environment configuration & FIPS tests
│   ├── lead-service.test.ts      # Lead intake & HMAC webhook tests
│   └── libsql-seo.test.ts        # Database, rate limiter, and API tests
├── .env.example                  # Comprehensive environment manifest
├── AGENTS.md                     # Agent operating manual & non-negotiables
├── best-practices.md             # Engineering standards & code quality rules
├── CHANGELOG.md                  # Chronological record of architectural changes
└── TODO.md                       # Task tracker and milestone roadmap
```

---

## 3. Design System & Frontend Standards

### Typography & Fonts
- **Headings & Titles**: **Comfortaa** (`font-family: 'Comfortaa', cursive, sans-serif`).
- **Body, Inputs & Technical Readouts**: **Lexend Deca** (`font-family: 'Lexend Deca', 'Lexend', sans-serif`).
- **Micro-Labels & Avionics Tags**: Uppercase `label-sm` or `label-md` with expanded letter spacing (`tracking-wider`).

### Ancient Roman Glassmorphism Color Palette
```css
/* Substrate & Backgrounds */
--color-substrate: #0D0E12;          /* True Gunmetal Black */
--color-surface: #121317;            /* Base surface container */
--color-surface-container: #1F1F24;  /* Elevated panel base */

/* Core Accents */
--color-primary: #6A0DAD;            /* Imperial Purple - Authority & Security */
--color-secondary: #20B2AA;          /* Roman Aqua - Telemetry & Equilibrium */
--color-interactive: #3EB991;        /* Patina Green - CTAs & Affirmative State */

/* Foreground & Readouts */
--color-text-primary: #F5FFFA;       /* Vitreous White - High-contrast text */
--color-text-muted: #8C94A8;         /* Conchoidal Gray - Secondary metrics */
```

### Iconography Rule
- **Tabler Icons Exclusively**: All icons must use Tabler inline SVGs or Tabler CSS classes.
- **Strict Prohibition**: Lucide icons are strictly prohibited and must not be imported or used.

---

## 4. Environment Configuration & Security

All environment configuration is governed by `src/server/env-validator.ts` and validated on application startup.

### Environment Segregation (`APP_ENV`)

| Environment Tier | Characteristics & Enforcements |
| :--- | :--- |
| `development` | Relaxed checks, local SQLite (`file:./data/...`), non-blocking warnings for missing keys. |
| `staging` | Strict type checking, staging LibSQL replica, mandatory webhook HMAC configuration. |
| `production` | Mandatory HTTPS `APP_URL`, minimum 32-char HMAC webhook secret, 24-char admin token, FIPS-140-2 compliance. |
| `air-gapped-defense` | Zero external network calls, mandatory FIPS-140-2 mode, local replica synchronization, encrypted database tokens. |

### Environment Variables Quick Reference

```bash
# Runtime
NODE_ENV=production
APP_ENV=production
PORT=4000
APP_URL=https://lxv.app

# Database (LibSQL / Turso)
LIBSQL_URL=file:./data/enterprise-i18n.db
LIBSQL_AUTH_TOKEN=
TURSO_SYNC_URL=
TURSO_SYNC_INTERVAL=60

# Webhooks & Integrations
LEAD_WEBHOOK_URL=https://hooks.slack.com/services/...
LEAD_WEBHOOK_SECRET=your-32-character-hmac-sha256-secret-key-here
LEAD_WEBHOOK_ALLOWED_HOSTS=hooks.slack.com,api.hubspot.com,crm.lxv.app

# Governance & Administration
ADMIN_API_TOKEN=your-24-character-admin-bearer-token-here

# Defense Compliance
FIPS_COMPLIANCE_MODE=true
SECURITY_AUDIT_LOGGING=true
SECRET_ROTATION_INTERVAL_DAYS=90
```

---

## 5. Backend API & Webhook Specifications

### Public Endpoints

#### 1. Service Health & Observability
- **Route**: `GET /api/health`
- **Response**:
  ```json
  {
    "status": "healthy",
    "timestamp": "2026-11-29T08:00:00.000Z",
    "uptimeSeconds": 1420.5,
    "libsql": {
      "mode": "local-file",
      "healthy": true,
      "latencyMs": 1.2,
      "schemaVersion": 2
    },
    "webhook": { "configured": true },
    "llm": { "gemini": true, "openai": false, "anthropic": false }
  }
  ```

#### 2. Consultation Lead Intake
- **Route**: `POST /api/contact`
- **Rate Limit**: Sliding window, 20 requests per minute per IP.
- **Payload**:
  ```json
  {
    "name": "Elena Rostova",
    "email": "elena.rostova@meridian-energy.ca",
    "company": "Meridian Energy Corp",
    "serviceScope": "Grid Integration Feasibility",
    "budget": "$1M - $5M",
    "timeline": "6-12 Months",
    "needsNda": true,
    "message": "Requesting technical consultation regarding symbiotic microgrid deployment.",
    "consentAccepted": true,
    "caslConsent": false
  }
  ```
- **Response (201 Created)**:
  ```json
  {
    "success": true,
    "receiptId": "inq_1795869305325_8qwt8l",
    "status": "new",
    "message": "Consultation inquiry recorded successfully.",
    "timestamp": "2026-11-29T08:00:00.000Z"
  }
  ```

#### 3. Lead Status Verification
- **Route**: `GET /api/contact/status?id=<receiptId>&email=<workEmail>`
- **Response**: Returns current review status (`new`, `reviewed`, `scheduled`, `archived`) without exposing internal notes.

### Protected Administrative Endpoints
Requires header: `Authorization: Bearer <ADMIN_API_TOKEN>`.
- `GET /api/admin/inquiries?limit=50&status=new` — Paginated inquiry listing.
- `PATCH /api/admin/inquiries/:id` — Update status and append to `inquiry_audit_log`.
- `GET /api/admin/metrics` — Status breakdowns and NDA request statistics.
- `POST /api/admin/sync` — Trigger manual embedded replica synchronization.

### Outbound Webhook Verification
Outbound webhook payloads are signed via HMAC-SHA256:
- Header `X-Webhook-Signature`: `sha256=<hex_digest>`
- Header `X-Webhook-Timestamp`: Unix millisecond timestamp
- Verify digest over: `${X-Webhook-Timestamp}.${rawPayload}`

---

## 6. Testing & Quality Verification

Run all test suites before pushing code changes:

```bash
# 1. Typecheck & Static Analysis
npm run typecheck
npx ng lint

# 2. Bun Server & Edge Test Suites (15 tests across 4 suites)
bun test tests

# 3. Angular Zoneless Unit Tests (9 tests)
npx ng test --watch=false

# 4. Production Application Build Check
npm run build

# 5. Go Edge Gateway Tests (requires Go 1.22+)
cd edge && make test && make bench
```

---

## 7. Canadian Legal & Digital-Risk Compliance Guardrails

1. **PIPEDA & Alberta PIPA**:
   - Collect only necessary business contact data for consultation review.
   - Separate mandatory inquiry handling consent from marketing communication consent.
2. **CASL Compliance**:
   - Optional, explicit opt-in for electronic marketing updates.
   - Never pre-check marketing consent boxes.
3. **Competition Act (Truthful Advertising)**:
   - All performance metrics, efficiency ratings, or case studies must be substantiated prior to publication.
   - Mark unverified claims as *"Substantiate before publishing"*.
4. **IP Protection Non-Negotiables**:
   - Never publish proprietary wellsite UWIs, geological coordinates, thermodynamic setpoints, fluid mixtures, or internal RL dispatch algorithms.
