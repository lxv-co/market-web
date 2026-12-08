import { createClient, type Client, type InStatement } from '@libsql/client';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import {
  DEFAULT_LOCALE_BUNDLES,
  normalizeLocale,
  SUPPORTED_LOCALES,
} from '../app/core/default-i18n.data';
import type {
  EnterpriseLocaleBundle,
  LocaleDescriptor,
  SupportedLocale,
} from '../app/core/enterprise-i18n.model';
import { migrateSeoPages } from './seo-pages-migration';
import { migrateBlogPosts } from './blog-posts-migration';

export type InquiryStatus = 'new' | 'reviewed' | 'scheduled' | 'archived';

export interface ContactInquiryInput {
  locale: SupportedLocale;
  fullName: string;
  workEmail: string;
  organization: string;
  roleTitle: string;
  serviceScope: string;
  budgetBand: string;
  timeline?: string;
  needsNda?: boolean;
  message: string;
  leadScore: number;
  leadIntent: string;
  leadSummary?: string;
  suggestedAction?: string;
  routeUsed?: string;
  ipHash?: string;
  consentAccepted: boolean;
}

export interface StoredInquiryReceipt {
  id: string;
  locale: SupportedLocale;
  status: InquiryStatus;
  createdAt: string;
}

export interface PublicInquiryStatus {
  id: string;
  locale: SupportedLocale;
  status: InquiryStatus;
  serviceScope: string;
  budgetBand: string;
  timeline: string;
  needsNda: boolean;
  createdAt: string;
}

export interface AdminInquiryRecord extends PublicInquiryStatus {
  fullName: string;
  workEmail: string;
  organization: string;
  roleTitle: string;
  message: string;
  leadScore: number;
  leadIntent: string;
  leadSummary: string;
  suggestedAction: string;
  routeUsed: string;
}

export interface InquiryAuditEntry {
  id: string;
  inquiryId: string;
  previousStatus: string;
  newStatus: InquiryStatus;
  actor: string;
  changedAt: string;
}

export interface InquiryMetrics {
  total: number;
  byStatus: Record<InquiryStatus, number>;
  ndaRequestedCount: number;
  schemaVersion: number;
  recentAuditLogs: InquiryAuditEntry[];
}

export interface LibsqlHealthStatus {
  connected: boolean;
  mode: 'local-file' | 'memory' | 'remote' | 'embedded-replica';
  localesCount: number;
  schemaVersion: number;
  totalInquiries: number;
  latencyMs: number;
}

export const CURRENT_SCHEMA_VERSION = 4;

let clientInstance: Client | null = null;
let clientMode: LibsqlHealthStatus['mode'] = 'local-file';
let initPromise: Promise<void> | null = null;

function resolveLibsqlConfig(): {
  url: string;
  authToken?: string;
  syncUrl?: string;
  syncInterval?: number;
  mode: LibsqlHealthStatus['mode'];
} {
  const rawUrl =
    process.env['LIBSQL_URL']?.trim() || process.env['TURSO_DATABASE_URL']?.trim() || '';
  const authToken =
    process.env['LIBSQL_AUTH_TOKEN']?.trim() || process.env['TURSO_AUTH_TOKEN']?.trim() || undefined;
  const syncUrl =
    process.env['LIBSQL_SYNC_URL']?.trim() || process.env['TURSO_SYNC_URL']?.trim() || undefined;
  const rawSyncInterval = Number(process.env['TURSO_SYNC_INTERVAL'] ?? 60);
  const syncInterval =
    Number.isFinite(rawSyncInterval) && rawSyncInterval >= 5 ? Math.floor(rawSyncInterval) : 60;

  if (rawUrl) {
    if (rawUrl === ':memory:' || rawUrl === 'file::memory:') {
      return { url: rawUrl, authToken, mode: 'memory' };
    }
    if (rawUrl.startsWith('file:')) {
      const filePart = rawUrl.slice(5).split('?')[0];
      if (filePart) {
        const dir = dirname(resolve(process.cwd(), filePart));
        if (!existsSync(dir)) {
          mkdirSync(dir, { recursive: true });
        }
      }
      if (syncUrl) {
        return { url: rawUrl, syncUrl, authToken, syncInterval, mode: 'embedded-replica' };
      }
      return { url: rawUrl, authToken, mode: 'local-file' };
    }
    return { url: rawUrl, authToken, mode: 'remote' };
  }

  const dbPath = resolve(process.cwd(), 'data', 'enterprise-i18n.db');
  const dir = dirname(dbPath);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
  const localUrl = `file:${dbPath}`;
  if (syncUrl) {
    return { url: localUrl, syncUrl, authToken, syncInterval, mode: 'embedded-replica' };
  }
  return { url: localUrl, authToken, mode: 'local-file' };
}

export function getLibsqlClient(): Client {
  if (!clientInstance) {
    const cfg = resolveLibsqlConfig();
    clientMode = cfg.mode;
    clientInstance = createClient({
      url: cfg.url,
      ...(cfg.authToken ? { authToken: cfg.authToken } : {}),
      ...(cfg.syncUrl ? { syncUrl: cfg.syncUrl, syncInterval: cfg.syncInterval } : {}),
    });
  }
  return clientInstance;
}

export async function syncLibsqlReplica(): Promise<boolean> {
  const db = getLibsqlClient();
  if (clientMode !== 'embedded-replica' || typeof db.sync !== 'function') {
    return false;
  }
  await db.sync();
  return true;
}

async function applyLocalPragmas(db: Client): Promise<void> {
  await db.execute('PRAGMA foreign_keys = ON');
  // Per Turso Cloud docs, journal_mode and busy_timeout are managed internally by Turso Cloud
  // and must only be configured for local SQLite file instances.
  if (clientMode === 'local-file') {
    await db.execute('PRAGMA journal_mode = WAL');
    await db.execute('PRAGMA synchronous = NORMAL');
    await db.execute('PRAGMA busy_timeout = 5000');
  }
}

async function migrateContactInquiriesColumns(db: Client): Promise<void> {
  const tableInfo = await db.execute('PRAGMA table_info(contact_inquiries)');
  const existingCols = new Set(tableInfo.rows.map((row) => String(row['name'] ?? '')));

  const requiredColumns: [string, string][] = [
    ['timeline', "TEXT NOT NULL DEFAULT '1–3 Months'"],
    ['needs_nda', 'INTEGER NOT NULL DEFAULT 0'],
    ['lead_summary', "TEXT NOT NULL DEFAULT ''"],
    ['suggested_action', "TEXT NOT NULL DEFAULT ''"],
    ['route_used', "TEXT NOT NULL DEFAULT 'server'"],
    ['status', "TEXT NOT NULL DEFAULT 'new'"],
    ['ip_hash', "TEXT NOT NULL DEFAULT ''"],
  ];

  for (const [colName, colDef] of requiredColumns) {
    if (!existingCols.has(colName)) {
      await db.execute(`ALTER TABLE contact_inquiries ADD COLUMN ${colName} ${colDef}`);
    }
  }
}

export async function ensureLibsqlSchema(): Promise<void> {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const db = getLibsqlClient();
    await applyLocalPragmas(db);

    await db.execute(`
      CREATE TABLE IF NOT EXISTS _schema_version (
        version INTEGER PRIMARY KEY,
        description TEXT NOT NULL,
        applied_at TEXT NOT NULL
      )
    `);

    await db.execute(`
      CREATE TABLE IF NOT EXISTS locales (
        code TEXT PRIMARY KEY,
        bcp47 TEXT NOT NULL,
        og_locale TEXT NOT NULL,
        native_name TEXT NOT NULL,
        hreflang TEXT NOT NULL,
        is_default INTEGER NOT NULL DEFAULT 0
      )
    `);

    await db.execute(`
      CREATE TABLE IF NOT EXISTS localized_content (
        locale TEXT PRIMARY KEY,
        bundle_json TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (locale) REFERENCES locales(code)
      )
    `);

    await db.execute(`
      CREATE TABLE IF NOT EXISTS contact_inquiries (
        id TEXT PRIMARY KEY,
        locale TEXT NOT NULL,
        full_name TEXT NOT NULL,
        work_email TEXT NOT NULL,
        organization TEXT NOT NULL,
        role_title TEXT NOT NULL,
        service_scope TEXT NOT NULL,
        budget_band TEXT NOT NULL,
        timeline TEXT NOT NULL DEFAULT '1–3 Months',
        needs_nda INTEGER NOT NULL DEFAULT 0,
        message TEXT NOT NULL,
        lead_score INTEGER NOT NULL,
        lead_intent TEXT NOT NULL,
        lead_summary TEXT NOT NULL DEFAULT '',
        suggested_action TEXT NOT NULL DEFAULT '',
        route_used TEXT NOT NULL DEFAULT 'server',
        status TEXT NOT NULL DEFAULT 'new',
        ip_hash TEXT NOT NULL DEFAULT '',
        consent_accepted INTEGER NOT NULL,
        created_at TEXT NOT NULL
      )
    `);

    await migrateContactInquiriesColumns(db);

    // SEO pages schema + `_schema_version` → 3 (idempotent; draft-only tables)
    await migrateSeoPages(db);

    // Blog posts schema + `_schema_version` → 4 (idempotent; draft-only tables)
    await migrateBlogPosts(db);

    await db.execute(`
      CREATE TABLE IF NOT EXISTS inquiry_audit_log (
        id TEXT PRIMARY KEY,
        inquiry_id TEXT NOT NULL,
        previous_status TEXT NOT NULL,
        new_status TEXT NOT NULL,
        actor TEXT NOT NULL,
        changed_at TEXT NOT NULL,
        FOREIGN KEY (inquiry_id) REFERENCES contact_inquiries(id) ON DELETE CASCADE
      )
    `);

    await db.execute(
      'CREATE INDEX IF NOT EXISTS idx_inquiries_status_created ON contact_inquiries(status, created_at DESC)',
    );
    await db.execute(
      'CREATE INDEX IF NOT EXISTS idx_inquiries_email_id ON contact_inquiries(id, LOWER(work_email))',
    );
    await db.execute(
      'CREATE INDEX IF NOT EXISTS idx_audit_inquiry_changed ON inquiry_audit_log(inquiry_id, changed_at DESC)',
    );

    const nowIso = new Date().toISOString();
    const seedStatements: InStatement[] = [];

    for (const loc of SUPPORTED_LOCALES) {
      seedStatements.push({
        sql: `
          INSERT INTO locales (code, bcp47, og_locale, native_name, hreflang, is_default)
          VALUES (?, ?, ?, ?, ?, ?)
          ON CONFLICT(code) DO UPDATE SET
            bcp47 = excluded.bcp47,
            og_locale = excluded.og_locale,
            native_name = excluded.native_name,
            hreflang = excluded.hreflang
        `,
        args: [
          loc.code,
          loc.bcp47,
          loc.ogLocale,
          loc.nativeName,
          loc.hreflang,
          loc.code === 'en' ? 1 : 0,
        ],
      });

      const bundle = DEFAULT_LOCALE_BUNDLES[loc.code];
      seedStatements.push({
        sql: `
          INSERT INTO localized_content (locale, bundle_json, updated_at)
          VALUES (?, ?, ?)
          ON CONFLICT(locale) DO UPDATE SET
            bundle_json = excluded.bundle_json,
            updated_at = excluded.updated_at
        `,
        args: [loc.code, JSON.stringify(bundle), nowIso],
      });
    }

    seedStatements.push({
      sql: `
        INSERT INTO _schema_version (version, description, applied_at)
        VALUES (?, ?, ?)
        ON CONFLICT(version) DO NOTHING
      `,
      args: [
        CURRENT_SCHEMA_VERSION,
        'Enterprise locales, contact_inquiries, inquiry_audit_log, and blog_posts schema',
        nowIso,
      ],
    });

    await db.batch(seedStatements, 'write');
  })().catch((err) => {
    initPromise = null;
    throw err;
  });

  return initPromise;
}

export async function listAvailableLocales(): Promise<LocaleDescriptor[]> {
  await ensureLibsqlSchema();
  const db = getLibsqlClient();
  const result = await db.execute(
    'SELECT code, bcp47, og_locale, native_name, hreflang FROM locales ORDER BY is_default DESC, code ASC',
  );
  return result.rows.map((row) => ({
    code: normalizeLocale(String(row['code'] ?? 'en')),
    bcp47: String(row['bcp47'] ?? 'en-US'),
    ogLocale: String(row['og_locale'] ?? 'en_US'),
    nativeName: String(row['native_name'] ?? 'English'),
    hreflang: String(row['hreflang'] ?? 'en-US'),
  }));
}

export async function getLocalizedBundle(rawLocale: string): Promise<EnterpriseLocaleBundle> {
  const code = normalizeLocale(rawLocale);
  await ensureLibsqlSchema();
  const db = getLibsqlClient();
  const res = await db.execute({
    sql: 'SELECT bundle_json FROM localized_content WHERE locale = ? LIMIT 1',
    args: [code],
  });

  const rawJson = res.rows[0]?.['bundle_json'];
  if (typeof rawJson === 'string' && rawJson.length > 0) {
    return JSON.parse(rawJson) as EnterpriseLocaleBundle;
  }
  return DEFAULT_LOCALE_BUNDLES[code];
}

function normalizeStatus(raw: unknown): InquiryStatus {
  if (raw === 'reviewed' || raw === 'scheduled' || raw === 'archived') {
    return raw;
  }
  return 'new';
}

export async function saveContactInquiry(
  input: ContactInquiryInput,
): Promise<StoredInquiryReceipt> {
  await ensureLibsqlSchema();
  const db = getLibsqlClient();
  const id = `inq_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const auditId = `aud_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const createdAt = new Date().toISOString();
  const timeline = input.timeline?.trim() || '1–3 Months';

  await db.batch(
    [
      {
        sql: `
          INSERT INTO contact_inquiries (
            id, locale, full_name, work_email, organization, role_title,
            service_scope, budget_band, timeline, needs_nda, message,
            lead_score, lead_intent, lead_summary, suggested_action,
            route_used, status, ip_hash, consent_accepted, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        args: [
          id,
          input.locale,
          input.fullName,
          input.workEmail,
          input.organization,
          input.roleTitle,
          input.serviceScope,
          input.budgetBand,
          timeline,
          input.needsNda ? 1 : 0,
          input.message,
          input.leadScore,
          input.leadIntent,
          input.leadSummary ?? '',
          input.suggestedAction ?? '',
          input.routeUsed ?? 'server',
          'new',
          input.ipHash ?? '',
          input.consentAccepted ? 1 : 0,
          createdAt,
        ],
      },
      {
        sql: `
          INSERT INTO inquiry_audit_log (id, inquiry_id, previous_status, new_status, actor, changed_at)
          VALUES (?, ?, ?, ?, ?, ?)
        `,
        args: [auditId, id, 'created', 'new', 'public-intake', createdAt],
      },
    ],
    'write',
  );

  return {
    id,
    locale: input.locale,
    status: 'new',
    createdAt,
  };
}

export async function getContactInquiryStatus(
  id: string,
  workEmail: string,
): Promise<PublicInquiryStatus | null> {
  await ensureLibsqlSchema();
  const db = getLibsqlClient();
  const res = await db.execute({
    sql: `
      SELECT id, locale, status, service_scope, budget_band, timeline, needs_nda, created_at
      FROM contact_inquiries
      WHERE id = ? AND LOWER(work_email) = LOWER(?)
      LIMIT 1
    `,
    args: [id.trim(), workEmail.trim()],
  });

  const row = res.rows[0];
  if (!row) return null;

  return {
    id: String(row['id']),
    locale: normalizeLocale(String(row['locale'] ?? 'en')),
    status: normalizeStatus(row['status']),
    serviceScope: String(row['service_scope'] ?? ''),
    budgetBand: String(row['budget_band'] ?? ''),
    timeline: String(row['timeline'] ?? '1–3 Months'),
    needsNda: Number(row['needs_nda'] ?? 0) === 1,
    createdAt: String(row['created_at'] ?? ''),
  };
}

export async function listContactInquiries(
  limit = 50,
  statusFilter?: string,
): Promise<AdminInquiryRecord[]> {
  await ensureLibsqlSchema();
  const db = getLibsqlClient();
  const clampedLimit = Math.min(200, Math.max(1, Math.floor(limit)));
  const hasFilter =
    statusFilter === 'new' ||
    statusFilter === 'reviewed' ||
    statusFilter === 'scheduled' ||
    statusFilter === 'archived';

  const res = hasFilter
    ? await db.execute({
        sql: `
          SELECT id, locale, status, full_name, work_email, organization, role_title,
                 service_scope, budget_band, timeline, needs_nda, message,
                 lead_score, lead_intent, lead_summary, suggested_action, route_used, created_at
          FROM contact_inquiries
          WHERE status = ?
          ORDER BY created_at DESC
          LIMIT ?
        `,
        args: [statusFilter, clampedLimit],
      })
    : await db.execute({
        sql: `
          SELECT id, locale, status, full_name, work_email, organization, role_title,
                 service_scope, budget_band, timeline, needs_nda, message,
                 lead_score, lead_intent, lead_summary, suggested_action, route_used, created_at
          FROM contact_inquiries
          ORDER BY created_at DESC
          LIMIT ?
        `,
        args: [clampedLimit],
      });

  return res.rows.map((row) => ({
    id: String(row['id']),
    locale: normalizeLocale(String(row['locale'] ?? 'en')),
    status: normalizeStatus(row['status']),
    fullName: String(row['full_name'] ?? ''),
    workEmail: String(row['work_email'] ?? ''),
    organization: String(row['organization'] ?? ''),
    roleTitle: String(row['role_title'] ?? ''),
    serviceScope: String(row['service_scope'] ?? ''),
    budgetBand: String(row['budget_band'] ?? ''),
    timeline: String(row['timeline'] ?? '1–3 Months'),
    needsNda: Number(row['needs_nda'] ?? 0) === 1,
    message: String(row['message'] ?? ''),
    leadScore: Number(row['lead_score'] ?? 0),
    leadIntent: String(row['lead_intent'] ?? 'Medium'),
    leadSummary: String(row['lead_summary'] ?? ''),
    suggestedAction: String(row['suggested_action'] ?? ''),
    routeUsed: String(row['route_used'] ?? 'server'),
    createdAt: String(row['created_at'] ?? ''),
  }));
}

export async function updateContactInquiryStatus(
  id: string,
  status: InquiryStatus,
  actor = 'admin-api',
): Promise<boolean> {
  await ensureLibsqlSchema();
  const db = getLibsqlClient();
  const cleanId = id.trim();

  const existing = await db.execute({
    sql: 'SELECT status FROM contact_inquiries WHERE id = ? LIMIT 1',
    args: [cleanId],
  });
  const row = existing.rows[0];
  if (!row) return false;

  const previousStatus = String(row['status'] ?? 'new');
  const auditId = `aud_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const changedAt = new Date().toISOString();

  await db.batch(
    [
      {
        sql: 'UPDATE contact_inquiries SET status = ? WHERE id = ?',
        args: [status, cleanId],
      },
      {
        sql: `
          INSERT INTO inquiry_audit_log (id, inquiry_id, previous_status, new_status, actor, changed_at)
          VALUES (?, ?, ?, ?, ?, ?)
        `,
        args: [auditId, cleanId, previousStatus, status, actor, changedAt],
      },
    ],
    'write',
  );

  return true;
}

export async function getInquiryMetrics(auditLimit = 20): Promise<InquiryMetrics> {
  await ensureLibsqlSchema();
  const db = getLibsqlClient();
  const clampedAuditLimit = Math.min(100, Math.max(1, Math.floor(auditLimit)));

  const [statusRows, ndaRow, versionRow, auditRows] = await db.batch(
    [
      'SELECT status, COUNT(*) AS cnt FROM contact_inquiries GROUP BY status',
      'SELECT COUNT(*) AS cnt FROM contact_inquiries WHERE needs_nda = 1',
      'SELECT COALESCE(MAX(version), 0) AS ver FROM _schema_version',
      {
        sql: `
          SELECT id, inquiry_id, previous_status, new_status, actor, changed_at
          FROM inquiry_audit_log
          ORDER BY changed_at DESC
          LIMIT ?
        `,
        args: [clampedAuditLimit],
      },
    ],
    'read',
  );

  const byStatus: Record<InquiryStatus, number> = {
    new: 0,
    reviewed: 0,
    scheduled: 0,
    archived: 0,
  };
  let total = 0;
  for (const row of statusRows.rows) {
    const st = normalizeStatus(row['status']);
    const cnt = Number(row['cnt'] ?? 0);
    byStatus[st] = cnt;
    total += cnt;
  }

  const ndaRequestedCount = Number(ndaRow.rows[0]?.['cnt'] ?? 0);
  const schemaVersion = Number(versionRow.rows[0]?.['ver'] ?? CURRENT_SCHEMA_VERSION);
  const recentAuditLogs: InquiryAuditEntry[] = auditRows.rows.map((row) => ({
    id: String(row['id']),
    inquiryId: String(row['inquiry_id']),
    previousStatus: String(row['previous_status'] ?? 'new'),
    newStatus: normalizeStatus(row['new_status']),
    actor: String(row['actor'] ?? 'admin-api'),
    changedAt: String(row['changed_at'] ?? ''),
  }));

  return {
    total,
    byStatus,
    ndaRequestedCount,
    schemaVersion,
    recentAuditLogs,
  };
}

export async function checkLibsqlHealth(): Promise<LibsqlHealthStatus> {
  const startedAt = performance.now();
  try {
    await ensureLibsqlSchema();
    const db = getLibsqlClient();
    const [localesRes, inquiriesRes, versionRes] = await db.batch(
      [
        'SELECT COUNT(*) AS cnt FROM locales',
        'SELECT COUNT(*) AS cnt FROM contact_inquiries',
        'SELECT COALESCE(MAX(version), 0) AS ver FROM _schema_version',
      ],
      'read',
    );
    return {
      connected: true,
      mode: clientMode,
      localesCount: Number(localesRes.rows[0]?.['cnt'] ?? 0),
      schemaVersion: Number(versionRes.rows[0]?.['ver'] ?? CURRENT_SCHEMA_VERSION),
      totalInquiries: Number(inquiriesRes.rows[0]?.['cnt'] ?? 0),
      latencyMs: Math.round((performance.now() - startedAt) * 100) / 100,
    };
  } catch {
    return {
      connected: false,
      mode: clientMode,
      localesCount: 0,
      schemaVersion: 0,
      totalInquiries: 0,
      latencyMs: Math.round((performance.now() - startedAt) * 100) / 100,
    };
  }
}
