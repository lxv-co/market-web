import { describe, expect, it } from 'vitest';
import { detectJurisdiction, parseAcceptLanguageList } from './eu-jurisdiction';

describe('EU/EEA/UK ePrivacy Jurisdiction Detection Engine', () => {
  it('detects EU, EEA, UK, and CH visitors via CDN/Edge country headers', () => {
    for (const code of ['DE', 'FR', 'ES', 'IT', 'NL', 'PL', 'SE', 'NO', 'IS', 'GB', 'CH']) {
      const res = detectJurisdiction({ headers: { 'cf-ipcountry': code } });
      expect(res.region).toBe('EU_EEA');
      expect(res.bannerRequired).toBe(true);
      expect(res.countryCode).toBe(code);
      expect(res.signalSource).toBe('edge-header');
    }

    const vercelFr = detectJurisdiction({ headers: new Headers({ 'x-vercel-ip-country': 'fr' }) });
    expect(vercelFr.bannerRequired).toBe(true);
    expect(vercelFr.countryCode).toBe('FR');
  });

  it('suppresses the banner for non-EU edge country headers and ignores unknown codes', () => {
    for (const code of ['CA', 'US', 'JP', 'AU', 'BR', 'SG']) {
      const res = detectJurisdiction({ headers: { 'x-cloud-run-country': code } });
      expect(res.region).toBe('NON_EU');
      expect(res.bannerRequired).toBe(false);
      expect(res.countryCode).toBe(code);
      expect(res.signalSource).toBe('edge-header');
    }

    // Unknown/Tor placeholder XX or T1 falls through cleanly to timezone/default
    const torFallback = detectJurisdiction({
      headers: { 'cf-ipcountry': 'XX' },
      timeZone: 'America/Edmonton',
    });
    expect(torFallback.region).toBe('NON_EU');
    expect(torFallback.bannerRequired).toBe(false);
    expect(torFallback.signalSource).toBe('timezone');
  });

  it('uses IANA timezone fallback accurately for EU vs non-EU zones', () => {
    for (const tz of ['Europe/Berlin', 'Europe/Paris', 'Europe/London', 'Atlantic/Canary', 'Europe/Warsaw']) {
      const res = detectJurisdiction({ timeZone: tz });
      expect(res.region).toBe('EU_EEA');
      expect(res.bannerRequired).toBe(true);
      expect(res.signalSource).toBe('timezone');
      expect(res.timeZone).toBe(tz);
    }

    // Non-EU European or North American zones do not falsely trigger EU ePrivacy UI
    for (const tz of [
      'America/Edmonton',
      'America/New_York',
      'Asia/Tokyo',
      'Europe/Moscow',
      'Europe/Kyiv',
      'Europe/Istanbul',
    ]) {
      const res = detectJurisdiction({ timeZone: tz });
      expect(res.region).toBe('NON_EU');
      expect(res.bannerRequired).toBe(false);
      expect(res.signalSource).toBe('timezone');
    }
  });

  it('falls back to explicit locale country subtags when timezone is ambiguous (UTC)', () => {
    const frenchCanadian = detectJurisdiction({
      timeZone: 'UTC',
      languages: ['fr-CA', 'en-CA'],
    });
    expect(frenchCanadian.region).toBe('NON_EU');
    expect(frenchCanadian.bannerRequired).toBe(false);
    expect(frenchCanadian.countryCode).toBe('CA');
    expect(frenchCanadian.signalSource).toBe('locale-tag');

    const germanLocale = detectJurisdiction({
      timeZone: 'UTC',
      headers: { 'accept-language': 'de-DE,de;q=0.9,en;q=0.8' },
    });
    expect(germanLocale.region).toBe('EU_EEA');
    expect(germanLocale.bannerRequired).toBe(true);
    expect(germanLocale.countryCode).toBe('DE');
    expect(germanLocale.signalSource).toBe('locale-tag');

    expect(parseAcceptLanguageList('fr-FR, fr;q=0.9, en-US;q=0.8')).toEqual(['fr-FR', 'fr', 'en-US']);
  });

  it('honors explicit query verification overrides and Global Privacy Control (Sec-GPC)', () => {
    const forceEu = detectJurisdiction({
      queryOverride: 'eu',
      headers: { 'cf-ipcountry': 'CA', 'sec-gpc': '1' },
      timeZone: 'America/Edmonton',
    });
    expect(forceEu.region).toBe('EU_EEA');
    expect(forceEu.bannerRequired).toBe(true);
    expect(forceEu.signalSource).toBe('override');
    expect(forceEu.gpcActive).toBe(true);

    const forceNonEu = detectJurisdiction({
      queryOverride: 'ca',
      headers: { 'cf-ipcountry': 'DE' },
      navigatorGpc: true,
    });
    expect(forceNonEu.region).toBe('NON_EU');
    expect(forceNonEu.bannerRequired).toBe(false);
    expect(forceNonEu.signalSource).toBe('override');
    expect(forceNonEu.gpcActive).toBe(true);
  });
});
