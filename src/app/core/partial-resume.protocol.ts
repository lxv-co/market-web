export type LandingRoutePath = '/' | '/l/architecture' | '/l/benchmarks' | '/l/lead-studio';

export interface PartialResumeFrame {
  version: number;
  discountPct: number;
  unixSec: number;
  routePath: LandingRoutePath;
}

export function normalizeLandingPath(rawPath: string): LandingRoutePath {
  const clean = rawPath.split('?')[0]?.replace(/\/+$/, '') || '/';
  if (
    clean === '/l/architecture' ||
    clean === '/l/benchmarks' ||
    clean === '/l/lead-studio'
  ) {
    return clean;
  }
  return '/';
}

/**
 * Decodes Go's Partial Resume binary frame:
 * [version:1][discountPct:1][unixSec:8 LE][pathLen:2 LE][pathBytes...]
 */
export function decodePartialResumeBinary(base64Payload: string): PartialResumeFrame | null {
  try {
    const raw = atob(base64Payload);
    if (raw.length < 12) return null;
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) {
      bytes[i] = raw.charCodeAt(i);
    }
    const view = new DataView(bytes.buffer);
    const version = view.getUint8(0);
    const discountPct = view.getUint8(1);
    const low = view.getUint32(2, true);
    const high = view.getUint32(6, true);
    const unixSec = high * 4294967296 + low;
    const pathLen = view.getUint16(10, true);
    if (bytes.length < 12 + pathLen) return null;
    const pathStr = new TextDecoder().decode(bytes.subarray(12, 12 + pathLen));
    return {
      version,
      discountPct,
      unixSec,
      routePath: normalizeLandingPath(pathStr),
    };
  } catch {
    return null;
  }
}
