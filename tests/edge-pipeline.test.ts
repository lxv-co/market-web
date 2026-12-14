import { describe, expect, test } from 'bun:test';
import { brotliDecompressSync } from 'node:zlib';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import {
  buildEdgeArtifacts,
  precompressBuffer,
  prepareEdgeSlab,
} from '../scripts/build-edge';
import { decodePartialResumeBinary, normalizeLandingPath } from '../src/app/core/partial-resume.protocol';

describe('Bun Edge Pre-Render, ESM & Partial Resume Pipeline', () => {
  test('prepareEdgeSlab preserves <app-root> hydration anchors, strips duplicate canonical/schema, and injects Go sentinels outside it', () => {
    const mockSsrHtml =
      '<!doctype html><html><head><title>App</title><link rel="canonical" href="https://example.com/" /><script id="schema-org-graph" type="application/ld+json">{}</script><script src="/assets/main.js"></script></head><body><app-root ngh="0"><!----><div>Ready</div></app-root></body></html>';

    const slab = prepareEdgeSlab(mockSsrHtml);
    expect(slab).toContain('<!--GO:HEAD_META-->');
    expect(slab).toContain('<!--GO:CSP_NONCE-->');
    expect(slab).toContain('<!--GO:STATE_INJECT-->');
    expect(slab).toContain('<!--nghm--><app-root ngh="0"><!----><div>Ready</div></app-root>');
    expect(slab).not.toContain('https://example.com/');
    expect(slab).not.toContain('id="schema-org-graph"');
    expect(slab).toContain('src="/assets/main.js"');
    expect(slab).toContain('nonce="<!--GO:CSP_NONCE-->"');

    const appStart = slab.indexOf('<app-root');
    const appEnd = slab.indexOf('</app-root>');
    const innerApp = slab.slice(appStart, appEnd);
    expect(innerApp).not.toContain('<!--GO:');
  });

  test('prepareEdgeSlab throws if <app-root> boundary is missing', () => {
    expect(() => prepareEdgeSlab('<html><body><div>Broken</div></body></html>')).toThrow();
  });

  test('precompressBuffer produces lossless Brotli and gzip payloads', () => {
    const sample = new TextEncoder().encode(
      'Sovereign AI Verdigris Interface Protocol · Brotli RFC 7932 verification payload',
    );
    const { br, gz } = precompressBuffer(sample);

    const unbr = new Uint8Array(brotliDecompressSync(br));
    const ungz = Bun.gunzipSync(gz);

    expect(unbr).toEqual(sample);
    expect(ungz).toEqual(sample);
  });

  test('decodePartialResumeBinary parses Go-emitted binary state frames and rejects malformed payloads', () => {
    const pathBytes = new TextEncoder().encode('/l/architecture');
    const buf = new Uint8Array(12 + pathBytes.length);
    const view = new DataView(buf.buffer);
    view.setUint8(0, 1);
    view.setUint8(1, 20);
    view.setUint32(2, 1795349680, true);
    view.setUint32(6, 0, true);
    view.setUint16(10, pathBytes.length, true);
    buf.set(pathBytes, 12);

    const b64 = Buffer.from(buf).toString('base64');
    const decoded = decodePartialResumeBinary(b64);
    expect(decoded).not.toBeNull();
    expect(decoded?.version).toBe(1);
    expect(decoded?.discountPct).toBe(20);
    expect(decoded?.routePath).toBe('/l/architecture');

    expect(decodePartialResumeBinary('AA==')).toBeNull();
    expect(decodePartialResumeBinary('!!!invalid-base64!!!')).toBeNull();
    expect(normalizeLandingPath('/l/benchmarks/?ref=go')).toBe('/l/benchmarks');
    expect(normalizeLandingPath('/unknown')).toBe('/');
  });

  test('buildEdgeArtifacts generates Go slab, tree-shaken ESM, and pre-compressed assets', async () => {
    const outDir = mkdtempSync(join(tmpdir(), 'edge-dist-'));
    try {
      const result = await buildEdgeArtifacts(resolve('src/index.html'), outDir);
      expect(existsSync(result.slabPath)).toBe(true);
      expect(existsSync(`${result.slabPath}.br`)).toBe(true);
      expect(existsSync(`${result.slabPath}.gz`)).toBe(true);

      const content = readFileSync(result.slabPath, 'utf8');
      expect(content).toContain('<!--nghm-->');
      expect(content).toContain('<!--GO:HEAD_META-->');
      expect(result.esmOutputs).toBeGreaterThanOrEqual(1);
      expect(result.compressedAssets).toBeGreaterThanOrEqual(3);
    } finally {
      rmSync(outDir, { recursive: true, force: true });
    }
  });
});
