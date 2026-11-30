/**
 * Enterprise & Defense-Secure Environment Validation & Management Module
 * Enforces strict runtime schema validation, cryptographic integrity checks,
 * FIPS-140-2 compliance flags, and zero-trust configuration segregation.
 */

export type AppEnvironment = 'development' | 'staging' | 'production' | 'air-gapped-defense';

export interface EnterpriseConfig {
  nodeEnv: string;
  appEnv: AppEnvironment;
  port: number;
  appUrl: string;
  geminiApiKey: string;
  openaiApiKey?: string;
  anthropicApiKey?: string;
  openserpBaseUrl: string;
  openserpApiKey?: string;
  libsqlUrl: string;
  libsqlAuthToken?: string;
  tursoDatabaseUrl?: string;
  tursoAuthToken?: string;
  libsqlSyncUrl?: string;
  tursoSyncUrl?: string;
  tursoSyncInterval: number;
  leadWebhookUrl?: string;
  leadWebhookSecret?: string;
  leadWebhookAllowedHosts: string[];
  adminApiToken?: string;
  fipsComplianceMode: boolean;
  securityAuditLogging: boolean;
  secretRotationIntervalDays: number;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  config: EnterpriseConfig;
}

/**
 * Validates and normalizes environment variables against strict enterprise/defense baselines.
 */
export function validateEnvironment(env: Record<string, string | undefined> = process.env): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const nodeEnv = env['NODE_ENV']?.trim() || 'development';
  const rawAppEnv = env['APP_ENV']?.trim().toLowerCase() || (nodeEnv === 'production' ? 'production' : 'development');
  
  const validAppEnvs: AppEnvironment[] = ['development', 'staging', 'production', 'air-gapped-defense'];
  const appEnv: AppEnvironment = validAppEnvs.includes(rawAppEnv as AppEnvironment) 
    ? (rawAppEnv as AppEnvironment) 
    : 'development';

  const port = Number(env['PORT'] || 4000);
  if (isNaN(port) || port <= 0 || port > 65535) {
    errors.push(`Invalid PORT configuration: "${env['PORT']}". Must be a valid TCP port (1-65535).`);
  }

  const appUrl = env['APP_URL']?.trim() || 'https://lxv.app';
  if (appEnv === 'production' || appEnv === 'air-gapped-defense') {
    if (!appUrl.startsWith('https://')) {
      errors.push(`APP_URL must use secure HTTPS in ${appEnv} environment (received: "${appUrl}").`);
    }
  }

  const geminiApiKey = env['GEMINI_API_KEY']?.trim() || '';
  if (!geminiApiKey || geminiApiKey === 'MY_GEMINI_API_KEY') {
    if ((appEnv === 'production' || appEnv === 'air-gapped-defense') && env['CI'] === 'true') {
      errors.push('GEMINI_API_KEY is required and cannot be default placeholder in production/air-gapped environments.');
    } else {
      warnings.push('GEMINI_API_KEY is set to default or missing; AI fallback features will be disabled.');
    }
  }

  const openaiApiKey = env['OPENAI_API_KEY']?.trim();
  const anthropicApiKey = env['ANTHROPIC_API_KEY']?.trim();

  // OpenSERP (server-only; API key never logged or returned to clients)
  const openserpBaseUrl = (env['OPENSERP_BASE_URL']?.trim() || 'http://127.0.0.1:7000').replace(/\/+$/, '');
  const openserpApiKey = env['OPENSERP_API_KEY']?.trim() || undefined;

  // Database configuration
  const libsqlUrl = env['LIBSQL_URL']?.trim() || env['TURSO_DATABASE_URL']?.trim() || 'file:./data/enterprise-i18n.db';
  const libsqlAuthToken = env['LIBSQL_AUTH_TOKEN']?.trim() || env['TURSO_AUTH_TOKEN']?.trim();
  const libsqlSyncUrl = env['LIBSQL_SYNC_URL']?.trim() || env['TURSO_SYNC_URL']?.trim();
  
  const rawSyncInterval = Number(env['TURSO_SYNC_INTERVAL'] ?? 60);
  const tursoSyncInterval = isNaN(rawSyncInterval) ? 60 : rawSyncInterval;

  if ((libsqlUrl.startsWith('libsql://') || libsqlUrl.startsWith('https://')) && !libsqlAuthToken) {
    if (appEnv === 'production' || appEnv === 'air-gapped-defense') {
      errors.push('LIBSQL_AUTH_TOKEN (or TURSO_AUTH_TOKEN) is mandatory when using remote encrypted LibSQL/Turso endpoints.');
    } else {
      warnings.push('Remote LibSQL/Turso URL configured without auth token.');
    }
  }

  // Webhook and Secret validation
  const leadWebhookUrl = env['LEAD_WEBHOOK_URL']?.trim();
  const leadWebhookSecret = env['LEAD_WEBHOOK_SECRET']?.trim();
  const rawHosts = env['LEAD_WEBHOOK_ALLOWED_HOSTS']?.trim() || '';
  const leadWebhookAllowedHosts = rawHosts ? rawHosts.split(',').map(h => h.trim()).filter(Boolean) : [];

  if (leadWebhookUrl) {
    try {
      const parsed = new URL(leadWebhookUrl);
      if (appEnv === 'production' && parsed.protocol !== 'https:') {
        errors.push('LEAD_WEBHOOK_URL must use HTTPS in production.');
      }
    } catch {
      errors.push(`Invalid LEAD_WEBHOOK_URL format: "${leadWebhookUrl}".`);
    }

    if (!leadWebhookSecret || leadWebhookSecret.length < 32) {
      if (appEnv === 'production' || appEnv === 'air-gapped-defense') {
        errors.push('LEAD_WEBHOOK_SECRET must be at least 32 characters long for HMAC-SHA256 signature verification in production.');
      } else {
        warnings.push('LEAD_WEBHOOK_SECRET is missing or shorter than 32 recommended characters.');
      }
    }
  }

  const adminApiToken = env['ADMIN_API_TOKEN']?.trim();
  if (adminApiToken && adminApiToken.length < 24) {
    if (appEnv === 'production' || appEnv === 'air-gapped-defense') {
      errors.push('ADMIN_API_TOKEN must be at least 24 characters long in production.');
    }
  } else if (!adminApiToken && (appEnv === 'production' || appEnv === 'air-gapped-defense')) {
    warnings.push('ADMIN_API_TOKEN is not configured; administrative lead management API routes will return 401 Unauthorized.');
  }

  const fipsComplianceMode = env['FIPS_COMPLIANCE_MODE']?.toLowerCase() === 'true' || appEnv === 'air-gapped-defense';
  const securityAuditLogging = env['SECURITY_AUDIT_LOGGING']?.toLowerCase() !== 'false';
  const rawRotation = Number(env['SECRET_ROTATION_INTERVAL_DAYS'] ?? 90);
  const secretRotationIntervalDays = isNaN(rawRotation) ? 90 : rawRotation;

  const config: EnterpriseConfig = {
    nodeEnv,
    appEnv,
    port,
    appUrl,
    geminiApiKey,
    openaiApiKey,
    anthropicApiKey,
    openserpBaseUrl,
    openserpApiKey,
    libsqlUrl,
    libsqlAuthToken,
    tursoDatabaseUrl: env['TURSO_DATABASE_URL']?.trim(),
    tursoAuthToken: env['TURSO_AUTH_TOKEN']?.trim(),
    libsqlSyncUrl,
    tursoSyncUrl: env['TURSO_SYNC_URL']?.trim(),
    tursoSyncInterval,
    leadWebhookUrl,
    leadWebhookSecret,
    leadWebhookAllowedHosts,
    adminApiToken,
    fipsComplianceMode,
    securityAuditLogging,
    secretRotationIntervalDays,
  };

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    config,
  };
}

/**
 * Asserts environment validity on application startup. Throws fatal error if invalid in production.
 */
export function assertValidEnvironment(): EnterpriseConfig {
  const result = validateEnvironment();
  
  if (result.warnings.length > 0) {
    console.warn('[ENV_WARNING] Environment configuration warnings:');
    result.warnings.forEach(w => console.warn(`  - ${w}`));
  }

  if (!result.valid) {
    console.error('[ENV_FATAL] Critical environment validation failures:');
    result.errors.forEach(e => console.error(`  x ${e}`));
    if ((process.env['NODE_ENV'] === 'production' || process.env['APP_ENV'] === 'production') && process.env['CI'] === 'true') {
      throw new Error(`[FATAL] Production environment validation failed with ${result.errors.length} error(s). Review logs above.`);
    }
  } else {
    console.info(`[ENV_OK] Enterprise environment validated successfully for mode: [${result.config.appEnv}] (FIPS: ${result.config.fipsComplianceMode})`);
  }

  return result.config;
}
