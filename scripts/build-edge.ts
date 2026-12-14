import { brotliCompressSync, constants as zlibConstants } from 'node:zlib';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';

export interface EdgeBuildResult {
  slabPath: string;
  slabBytes: number;
  compressedAssets: number;
  esmOutputs: number;
}

const TOKEN_HEAD_META = '<!--GO:HEAD_META-->';
const TOKEN_CSP_NONCE = '<!--GO:CSP_NONCE-->';
const TOKEN_STATE_INJECT = '<!--GO:STATE_INJECT-->';

export function prepareEdgeSlab(rawHtml: string): string {
  const appStart = rawHtml.indexOf('<app-root');
  const appEnd = rawHtml.indexOf('</app-root>');
  if (appStart === -1 || appEnd === -1 || appEnd <= appStart) {
    throw new Error('SSR HTML must contain a valid <app-root>...</app-root> boundary.');
  }

  // Isolate the <app-root>...</app-root> subtree so HTMLRewriter never mutates hydration anchors inside it.
  const placeholder = '<!--__LXV_APP_ROOT_BOUNDARY__-->';
  const beforeApp = rawHtml.slice(0, appStart);
  const appRootSlice = rawHtml.slice(appStart, appEnd + '</app-root>'.length);
  const afterApp = rawHtml.slice(appEnd + '</app-root>'.length);

  let shellHtml = `${beforeApp}${placeholder}${afterApp}`;

  if (typeof HTMLRewriter !== 'undefined') {
    const rewriter = new HTMLRewriter()
      .on('link[rel="canonical"]', {
        element(el) {
          el.remove();
        },
      })
      .on('link[rel="alternate"][hreflang]', {
        element(el) {
          el.remove();
        },
      })
      .on('script#schema-org-graph', {
        element(el) {
          el.remove();
        },
      })
      .on('script', {
        element(el) {
          el.setAttribute('nonce', TOKEN_CSP_NONCE);
        },
      });
    shellHtml = rewriter.transform(shellHtml);
  }

  let output = shellHtml.replace(placeholder, appRootSlice);

  if (!output.includes('<!--nghm-->')) {
    output = output.replace('<app-root', '<!--nghm--><app-root');
  }

  if (!output.includes(TOKEN_HEAD_META)) {
    output = output.replace('</head>', `  ${TOKEN_HEAD_META}\n  </head>`);
  }

  if (!output.includes('id="ng-event-dispatch-contract"')) {
    output = output.replace(
      '</body>',
      `  <script id="ng-event-dispatch-contract" nonce="${TOKEN_CSP_NONCE}">window.__jsaction_bootstrap=window.__jsaction_bootstrap||function(){};</script>\n  </body>`,
    );
  }

  if (!output.includes('id="ng-state"')) {
    output = output.replace(
      '</body>',
      `  <script id="ng-state" type="application/json" nonce="${TOKEN_CSP_NONCE}">{"edge":${TOKEN_STATE_INJECT}}</script>\n  </body>`,
    );
  } else {
    output = output.replace(
      /<script([^>]*id="ng-state"[^>]*)>([\s\S]*?)<\/script>/,
      `<script$1>{"edge":${TOKEN_STATE_INJECT}}</script>`,
    );
  }

  const newStart = output.indexOf('<app-root');
  const newEnd = output.indexOf('</app-root>');
  const appBody = output.slice(newStart, newEnd);
  for (const tok of [TOKEN_HEAD_META, TOKEN_CSP_NONCE, TOKEN_STATE_INJECT]) {
    if (appBody.includes(tok)) {
      throw new Error(`Sentinel token ${tok} leaked inside <app-root>.`);
    }
  }

  return output;
}

export function precompressBuffer(raw: Uint8Array): { br: Uint8Array; gz: Uint8Array } {
  const br = brotliCompressSync(raw, {
    params: {
      [zlibConstants.BROTLI_PARAM_QUALITY]: 11,
      [zlibConstants.BROTLI_PARAM_SIZE_HINT]: raw.byteLength,
    },
  });
  const gz = Bun.gzipSync(raw, { level: 9 });
  return { br: new Uint8Array(br), gz };
}

function collectFiles(dir: string): string[] {
  const entries = readdirSync(dir);
  const files: string[] = [];
  for (const entry of entries) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      files.push(...collectFiles(full));
    } else if (st.isFile() && !entry.endsWith('.br') && !entry.endsWith('.gz')) {
      files.push(full);
    }
  }
  return files;
}

/**
 * Uses Bun's native bundler to transpile TypeScript runtime helpers into tree-shaken ESM
 * and pre-compresses all static assets + HTML slabs for Go mmap delivery.
 */
export async function buildEdgeArtifacts(
  sourceHtmlPath = resolve('src/index.html'),
  outDir = resolve('dist/edge'),
): Promise<EdgeBuildResult> {
  const slabsDir = join(outDir, 'slabs');
  const assetsDir = join(outDir, 'assets');
  const esmDir = join(assetsDir, 'esm');
  mkdirSync(slabsDir, { recursive: true });
  mkdirSync(assetsDir, { recursive: true });
  mkdirSync(esmDir, { recursive: true });

  const browserDistHtml = resolve('dist/app/browser/index.html');
  const browserCsrHtml = resolve('dist/app/browser/index.csr.html');
  const htmlInputPath = existsSync(browserDistHtml)
    ? browserDistHtml
    : existsSync(browserCsrHtml)
      ? browserCsrHtml
      : sourceHtmlPath;
  const rawHtml = readFileSync(htmlInputPath, 'utf8');
  const slabHtml = prepareEdgeSlab(rawHtml);

  const slabPath = join(slabsDir, 'index.html');
  writeFileSync(slabPath, slabHtml, 'utf8');

  const slabRaw = new Uint8Array(Buffer.from(slabHtml, 'utf8'));
  const slabCompressed = precompressBuffer(slabRaw);
  writeFileSync(`${slabPath}.br`, slabCompressed.br);
  writeFileSync(`${slabPath}.gz`, slabCompressed.gz);

  // Transpile pure TS runtime helpers to tree-shaken ESM with Bun.build
  let esmOutputs = 0;
  const protocolEntry = resolve('src/app/core/partial-resume.protocol.ts');
  if (existsSync(protocolEntry)) {
    const esmBuild = await Bun.build({
      entrypoints: [protocolEntry],
      outdir: esmDir,
      format: 'esm',
      target: 'browser',
      minify: true,
      splitting: true,
      naming: '[name]-[hash].[ext]',
    });
    if (esmBuild.success) {
      esmOutputs = esmBuild.outputs.length;
    }
  }

  // Pre-compress generated images, Angular browser bundles, and transpiled ESM modules
  let compressedAssets = 0;
  const browserBundlesDir = resolve('dist/app/browser');
  const sourceAssetDirs = [resolve('src/assets/images'), esmDir];
  if (existsSync(browserBundlesDir)) {
    sourceAssetDirs.push(browserBundlesDir);
  }
  for (const dir of sourceAssetDirs) {
    if (!existsSync(dir)) continue;
    for (const file of collectFiles(dir)) {
      const ext = extname(file).toLowerCase();
      if (!['.jpg', '.jpeg', '.webp', '.avif', '.css', '.js', '.woff2'].includes(ext)) continue;
      const raw = new Uint8Array(readFileSync(file));
      const { br, gz } = precompressBuffer(raw);
      const fileName = file.split('/').pop() ?? 'asset';
      const target = dir === esmDir ? file : join(assetsDir, fileName);
      if (target !== file) {
        writeFileSync(target, raw);
      }
      writeFileSync(`${target}.br`, br);
      writeFileSync(`${target}.gz`, gz);
      compressedAssets += 1;
    }
  }

  return {
    slabPath,
    slabBytes: slabRaw.byteLength,
    compressedAssets,
    esmOutputs,
  };
}

if (import.meta.main) {
  const result = await buildEdgeArtifacts();
  console.log(
    `[edge-build] emitted slab (${result.slabBytes} bytes), ${result.esmOutputs} ESM module(s), and pre-compressed ${result.compressedAssets} asset(s) to dist/edge`,
  );
}
