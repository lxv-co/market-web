import { describe, it, expect } from 'bun:test';
import { validateEnvironment } from '../src/server/env-validator';

describe('Enterprise Environment Validator & Defense Security Baseline', () => {
  it('validates default development environment gracefully', () => {
    const result = validateEnvironment({
      NODE_ENV: 'development',
      APP_ENV: 'development',
      PORT: '4000',
    });
    expect(result.valid).toBe(true);
    expect(result.config.appEnv).toBe('development');
    expect(result.config.port).toBe(4000);
    expect(result.config.fipsComplianceMode).toBe(false);
  });

  it('enforces strict https and secret requirements in production mode with CI', () => {
    const result = validateEnvironment({
      NODE_ENV: 'production',
      APP_ENV: 'production',
      CI: 'true',
      PORT: '4000',
      APP_URL: 'http://insecure-url.com', // invalid in production
      GEMINI_API_KEY: 'MY_GEMINI_API_KEY', // default placeholder invalid in production CI
      LEAD_WEBHOOK_URL: 'http://example.com/webhook', // insecure webhook in prod
      LEAD_WEBHOOK_SECRET: 'short', // too short secret
      ADMIN_API_TOKEN: 'tooshort', // too short admin token
    });

    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThan(0);
    expect(result.errors.some(e => e.includes('APP_URL'))).toBe(true);
    expect(result.errors.some(e => e.includes('GEMINI_API_KEY'))).toBe(true);
    expect(result.errors.some(e => e.includes('LEAD_WEBHOOK_URL'))).toBe(true);
    expect(result.errors.some(e => e.includes('LEAD_WEBHOOK_SECRET'))).toBe(true);
  });

  it('validates air-gapped defense environment with FIPS compliance mode', () => {
    const result = validateEnvironment({
      NODE_ENV: 'production',
      APP_ENV: 'air-gapped-defense',
      PORT: '8443',
      APP_URL: 'https://secure.defense.lxv.app',
      GEMINI_API_KEY: 'secure-gemini-key-1234567890',
      LIBSQL_URL: 'libsql://defense-db.internal',
      LIBSQL_AUTH_TOKEN: 'secure-auth-token-xyz-987654321',
      LEAD_WEBHOOK_URL: 'https://secure-audit.defense.internal/webhook',
      LEAD_WEBHOOK_SECRET: 'super-secure-hmac-sha256-secret-key-that-is-very-long-32-chars',
      ADMIN_API_TOKEN: 'secure-admin-bearer-token-12345678',
    });

    expect(result.valid).toBe(true);
    expect(result.config.appEnv).toBe('air-gapped-defense');
    expect(result.config.fipsComplianceMode).toBe(true);
    expect(result.config.port).toBe(8443);
  });
});
