# Engineering Best Practices & Architectural Standards

> **Mandatory Reference for Developers and Automated Engineering Agents**  
> Check this file and `AGENTS.md` before making any code modifications.

---

## 1. Core Architectural Principles

1. **Hyper-Modular Domain-Sorted Structure**:
   - Every file must have a single, clearly defined responsibility (Single Responsibility Principle).
   - Flat directory hierarchies: avoid deeply nested folders (maximum 2-3 levels deep).
   - Group by feature domain (e.g., `components/lead-capture.ts`, `server/lead-service.ts`, `core/seo-meta.service.ts`).

2. **Kebab-Case File Naming**:
   - All file and directory names **MUST** be in `kebab-case` (e.g., `env-validator.ts`, `lead-capture.ts`, `enterprise-api.ts`).
   - Component classes and services follow standard PascalCase in code, but file paths are strictly kebab-case without redundant `.component.ts` or `.service.ts` suffixes where possible.

3. **Monorepo TypeScript & Bun Standard**:
   - Rely on Bun for high-speed local testing, pre-compression pipelines, and edge scripts (`bun test tests`, `scripts/build-edge.ts`).
   - Treat dependencies cleanly without adding unnecessary bloat.

---

## 2. Frontend & Angular v21 Standards

1. **Zoneless State & Signals**:
   - **STRICT PROHIBITION**: Never import `zone.js` or use `provideZoneChangeDetection()`.
   - Use Angular Signals (`signal()`, `computed()`) for all dynamic and reactive state management.
   - Use `ChangeDetectionStrategy.OnPush` on every component decorator.
   - Use `update()` or `set()` on signals. Never use `mutate()`.

2. **Zero NgModel / FormsModule**:
   - **STRICT PROHIBITION**: Never use `ngModel` or import `FormsModule`.
   - All forms must be built using Reactive Forms (`FormGroup`, `FormControl`, `ReactiveFormsModule`).

3. **No Legacy Animation Modules**:
   - **STRICT PROHIBITION**: Do not import `@angular/animations` or `@angular/platform-browser/animations`.
   - Use standard CSS transitions, Tailwind utilities (`transition-all`, `duration-300`), or `motion` (vanilla JS) for complex animations.

4. **Typography & Styling**:
   - **Comfortaa**: Used exclusively for all headings, titles, modal banners, and major metric anchors.
   - **Lexend Deca**: Used for all body text, inputs, technical telemetry readouts, buttons, and badges.
   - **Tabler Icons Exclusively**: Render Tabler SVGs or classes. Never import Lucide icons.
   - **Roman Glassmorphism**: Utilize `#121317` / `#0D0E12` substrate, `#6A0DAD` Imperial Purple, `#20B2AA` Roman Aqua, `#3EB991` Patina Green, and translucent vitreous borders (`rgba(140, 148, 168, 0.15)`).

5. **HTML Validity & Control Flow**:
   - Use native Angular control flow (`@if`, `@for`, `@switch`).
   - Never separate matching opening and closing HTML tags across block braces (`{` or `}`).
   - Do not use JavaScript regular expressions directly inside template expressions.

---

## 3. Backend & API Standards (Hono & Node SSR)

1. **Centralized Data & Validation**:
   - Never invoke raw unvalidated requests directly into persistence layers.
   - Sanitize all text fields with strict length bounds and strip control characters.
   - Enforce sliding-window rate limiting on public mutation endpoints (`/api/contact`, `/api/leads`).

2. **Security & Zero Plain-Text Secrets**:
   - API keys and backend tokens (`GEMINI_API_KEY`, `ADMIN_API_TOKEN`, `LIBSQL_AUTH_TOKEN`) must never leak to the client browser.
   - Outbound webhooks must be validated against SSRF protection allowlists and signed with HMAC-SHA256 (`X-Webhook-Signature`).
   - Validate environment at startup using `assertValidEnvironment()` from `src/server/env-validator.ts`.

3. **Observability & Error Handling**:
   - Standardize responses with clear HTTP status codes (`201 Created`, `400 Bad Request`, `401 Unauthorized`, `429 Too Many Requests`).
   - Return structured JSON errors (`{ error: string }`).
   - Append status mutations to `inquiry_audit_log` with IP hash and timestamp.

---

## 4. Database & LibSQL Best Practices

1. **Parameterized Queries Exclusively**:
   - **NEVER** use string interpolation or raw SQL concatenation.
   - Use `db.execute({ sql: '...', args: [...] })` or `db.batch(...)`.

2. **Idempotent Schema Migrations**:
   - Track schema state in `_schema_version`.
   - Use `CREATE TABLE IF NOT EXISTS` and `CREATE INDEX IF NOT EXISTS`.

3. **Embedded Replicas & Cloud Safe**:
   - Support both local SQLite file mode (`file:./data/...`) and remote Turso clusters (`libsql://...`).
   - Scope PRAGMA statements (`journal_mode = WAL`, `busy_timeout = 5000`) to local file protocols only.

---

## 5. Testing & Verification Checklist

Before committing or completing any engineering task:
1. `bun test tests`: All 15+ backend, edge pipeline, environment, and LibSQL integration tests must pass.
2. `npx ng test --watch=false`: All 9+ Angular unit tests must pass.
3. `npx ng lint`: Zero ESLint warnings or errors.
4. `npm run build` / `compile_applet`: Production build must succeed cleanly.
5. Update `CHANGELOG.md` with every decision and architectural modification.
6. Update `TODO.md` with current progress and future roadmap.
