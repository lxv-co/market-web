import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  createWebRequestFromNodeRequest,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { wrapTime } from 'hono/timing';
import { existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createEnterpriseHonoApp } from './server/enterprise-api';
import { assertValidEnvironment } from './server/env-validator';

// Enforce strict enterprise & defense environment validation at startup
assertValidEnvironment();


const browserDistFolder = join(import.meta.dirname, '../browser');

const app = createEnterpriseHonoApp();
const angularApp = new AngularNodeAppEngine();

if (existsSync(browserDistFolder)) {
  const staticRoot = relative(process.cwd(), browserDistFolder) || '.';
  app.use('*', async (c, next) => {
    if (c.req.path === '/' || c.req.path.endsWith('/index.html')) {
      await next();
      return;
    }
    const res = await serveStatic({
      root: staticRoot,
      onFound: (_path, ctx) => {
        ctx.header('Cache-Control', 'public, max-age=31536000, immutable');
      },
    })(c, next);
    return res;
  });
}

app.all('*', async (c) => {
  const response = await wrapTime(
    c,
    'ssr',
    angularApp.handle(c.req.raw),
    'Angular SSR Render',
  );
  if (response) {
    return response;
  }
  return new Response('Not Found', {
    status: 404,
    headers: { 'x-angular-ssr-miss': '1' },
  });
});

if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = Number(process.env['PORT'] || 4000);
  const server = serve(
    {
      fetch: app.fetch,
      port,
    },
    (info) => {
      console.log(`Hono SSR server listening on http://localhost:${info.port}`);
    },
  );

  const shutdown = (signal: string) => {
    console.info(`Received ${signal}, shutting down Hono SSR server cleanly.`);
    server.close(() => process.exit(0));
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

export const reqHandler = createNodeRequestHandler(async (req, res, next) => {
  try {
    const webRes = await app.fetch(createWebRequestFromNodeRequest(req, true));
    if (webRes.headers.get('x-angular-ssr-miss') === '1') {
      next();
      return;
    }
    await writeResponseToNodeResponse(webRes, res);
  } catch (err) {
    next(err);
  }
});
