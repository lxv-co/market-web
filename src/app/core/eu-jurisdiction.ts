export type JurisdictionRegion = 'EU_EEA' | 'NON_EU';

export type JurisdictionSignalSource =
  | 'override'
  | 'edge-header'
  | 'timezone'
  | 'locale-tag'
  | 'default';

export interface JurisdictionAssessment {
  region: JurisdictionRegion;
  bannerRequired: boolean;
  countryCode: string | null;
  timeZone: string | null;
  signalSource: JurisdictionSignalSource;
  gpcActive: boolean;
}

export interface JurisdictionInputSignals {
  queryOverride?: string | null;
  headers?: Pick<Headers, 'get'> | Record<string, string | undefined> | null;
  timeZone?: string | null;
  languages?: readonly string[] | null;
  navigatorGpc?: boolean;
}

// EU-27 member states + EEA (IS, LI, NO) + UK/CH ePrivacy jurisdictions
export const EU_EEA_COUNTRY_CODES = new Set<string>([
  'AT',
  'BE',
  'BG',
  'HR',
  'CY',
  'CZ',
  'DK',
  'EE',
  'FI',
  'FR',
  'DE',
  'GR',
  'HU',
  'IE',
  'IT',
  'LV',
  'LT',
  'LU',
  'MT',
  'NL',
  'PL',
  'PT',
  'RO',
  'SK',
  'SI',
  'ES',
  'SE',
  'IS',
  'LI',
  'NO',
  'GB',
  'UK',
  'CH',
]);

// Exhaustive IANA timezones subject to EU/EEA/UK ePrivacy & GDPR consent rules
export const EU_EEA_TIMEZONES = new Set<string>([
  'Europe/Amsterdam',
  'Europe/Andorra',
  'Europe/Athens',
  'Europe/Berlin',
  'Europe/Bratislava',
  'Europe/Brussels',
  'Europe/Bucharest',
  'Europe/Budapest',
  'Europe/Busingen',
  'Europe/Copenhagen',
  'Europe/Dublin',
  'Europe/Gibraltar',
  'Europe/Guernsey',
  'Europe/Helsinki',
  'Europe/Isle_of_Man',
  'Europe/Jersey',
  'Europe/Lisbon',
  'Europe/Ljubljana',
  'Europe/London',
  'Europe/Luxembourg',
  'Europe/Madrid',
  'Europe/Malta',
  'Europe/Mariehamn',
  'Europe/Monaco',
  'Europe/Oslo',
  'Europe/Paris',
  'Europe/Prague',
  'Europe/Riga',
  'Europe/Rome',
  'Europe/San_Marino',
  'Europe/Sofia',
  'Europe/Stockholm',
  'Europe/Tallinn',
  'Europe/Vaduz',
  'Europe/Vatican',
  'Europe/Vienna',
  'Europe/Vilnius',
  'Europe/Warsaw',
  'Europe/Zagreb',
  'Europe/Zurich',
  'Asia/Nicosia',
  'Europe/Nicosia',
  'Atlantic/Azores',
  'Atlantic/Canary',
  'Atlantic/Faroe',
  'Atlantic/Madeira',
  'Atlantic/Reykjavik',
  'Arctic/Longyearbyen',
]);

const GEO_HEADER_KEYS = [
  'cf-ipcountry',
  'x-vercel-ip-country',
  'cloudfront-viewer-country',
  'fastly-client-country',
  'x-appengine-country',
  'x-cloud-run-country',
  'x-geo-country',
] as const;

function readHeader(
  headers: JurisdictionInputSignals['headers'],
  name: string,
): string | null {
  if (!headers) return null;
  if (typeof (headers as Pick<Headers, 'get'>).get === 'function') {
    return (headers as Pick<Headers, 'get'>).get(name);
  }
  const map = headers as Record<string, string | undefined>;
  const direct = map[name] ?? map[name.toLowerCase()];
  if (direct) return direct;
  const target = name.toLowerCase();
  for (const [k, v] of Object.entries(map)) {
    if (k.toLowerCase() === target && v) {
      return v;
    }
  }
  return null;
}

function normalizeCountryCode(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const trimmed = raw.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(trimmed)) return null;
  if (trimmed === 'XX' || trimmed === 'T1') return null;
  return trimmed;
}

function parseLocaleCountryTag(languages: readonly string[] | null | undefined): string | null {
  if (!languages || languages.length === 0) return null;
  for (const tag of languages) {
    const clean = tag.split(';')[0]?.trim() ?? '';
    const match = /^[a-z]{2,3}[-_]([A-Z]{2})\b/i.exec(clean);
    if (match?.[1]) {
      return match[1].toUpperCase();
    }
  }
  return null;
}

export function parseAcceptLanguageList(headerValue: string | null | undefined): string[] {
  if (!headerValue) return [];
  return headerValue
    .split(',')
    .map((entry) => entry.split(';')[0]?.trim() ?? '')
    .filter(Boolean);
}

export function detectJurisdiction(signals: JurisdictionInputSignals): JurisdictionAssessment {
  const secGpc = readHeader(signals.headers, 'sec-gpc')?.trim() === '1';
  const gpcActive = Boolean(signals.navigatorGpc || secGpc);
  const cleanTz = signals.timeZone?.trim() || null;

  const override = signals.queryOverride?.trim().toLowerCase();
  if (override === 'eu' || override === 'eea') {
    return {
      region: 'EU_EEA',
      bannerRequired: true,
      countryCode: 'EU',
      timeZone: cleanTz,
      signalSource: 'override',
      gpcActive,
    };
  }
  if (override === 'non-eu' || override === 'ca' || override === 'us') {
    return {
      region: 'NON_EU',
      bannerRequired: false,
      countryCode: override === 'ca' ? 'CA' : override === 'us' ? 'US' : null,
      timeZone: cleanTz,
      signalSource: 'override',
      gpcActive,
    };
  }

  for (const key of GEO_HEADER_KEYS) {
    const country = normalizeCountryCode(readHeader(signals.headers, key));
    if (country) {
      const isEu = EU_EEA_COUNTRY_CODES.has(country);
      return {
        region: isEu ? 'EU_EEA' : 'NON_EU',
        bannerRequired: isEu,
        countryCode: country,
        timeZone: cleanTz,
        signalSource: 'edge-header',
        gpcActive,
      };
    }
  }

  if (cleanTz) {
    if (EU_EEA_TIMEZONES.has(cleanTz)) {
      return {
        region: 'EU_EEA',
        bannerRequired: true,
        countryCode: null,
        timeZone: cleanTz,
        signalSource: 'timezone',
        gpcActive,
      };
    }
    // Concrete non-EU IANA zone (e.g. America/Edmonton, America/New_York, Asia/Tokyo)
    if (cleanTz !== 'UTC' && cleanTz !== 'Etc/UTC' && cleanTz.includes('/')) {
      return {
        region: 'NON_EU',
        bannerRequired: false,
        countryCode: null,
        timeZone: cleanTz,
        signalSource: 'timezone',
        gpcActive,
      };
    }
  }

  const acceptLanguages = parseAcceptLanguageList(readHeader(signals.headers, 'accept-language'));
  const combinedLangs = [...(signals.languages ?? []), ...acceptLanguages];
  const localeCountry = parseLocaleCountryTag(combinedLangs);
  if (localeCountry) {
    const isEuLocale = EU_EEA_COUNTRY_CODES.has(localeCountry);
    return {
      region: isEuLocale ? 'EU_EEA' : 'NON_EU',
      bannerRequired: isEuLocale,
      countryCode: localeCountry,
      timeZone: cleanTz,
      signalSource: 'locale-tag',
      gpcActive,
    };
  }

  return {
    region: 'NON_EU',
    bannerRequired: false,
    countryCode: null,
    timeZone: cleanTz,
    signalSource: 'default',
    gpcActive,
  };
}
