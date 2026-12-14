import express, { type Express } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import { pinoHttp } from 'pino-http';
import { corsOrigins, isProd } from './config/env.js';
import { logger } from './lib/logger.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import { router } from './routes/index.js';

/** Cookie name for the HttpOnly session token */
export const SESSION_COOKIE = 'adyapan_session';

/** Cookie options — HttpOnly, SameSite=None+Secure for cross-origin (frontend ≠ API domain) */
export function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: (isProd ? 'none' : 'lax') as 'none' | 'lax',
    secure: isProd,
    maxAge: 8 * 60 * 60 * 1000,
    path: '/',
  };
}

const VERCEL_DEPLOYMENT_RE =
  /^https:\/\/adyapan-report(?:-[a-z0-9]+)*-niranjanreddy0230-5464\.vercel\.app$/;

const DEFAULT_ALLOWED_ORIGINS = new Set([
  'https://report.adyapan.com',
  'https://www.report.adyapan.com',
  'https://adyapan-report-tawny.vercel.app',
  'https://adyapan-report-kx3x.vercel.app',
]);

export function isAllowedOrigin(origin: string): boolean {
  if (corsOrigins.includes(origin) || DEFAULT_ALLOWED_ORIGINS.has(origin)) return true;
  if (VERCEL_DEPLOYMENT_RE.test(origin)) return true;
  if (!isProd && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return true;
  return false;
}

export function createApp(): Express {
  const app = express();

  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc:     ["'none'"],
        // API serves JSON only — no scripts, styles, images or connections
        // to restrict. The only CSP needed is to prevent the /api/docs
        // Swagger UI from being framed (frameAncestors).
        frameAncestors: ["'none'"],
        objectSrc:      ["'none'"],
        // Swagger UI at /api/docs loads from unpkg CDN
        scriptSrc:      ["'self'", 'https://unpkg.com'],
        styleSrc:       ["'self'", "'unsafe-inline'", 'https://unpkg.com'],
        // Allow connections from any origin (this is a public API)
        connectSrc:     ["'self'", '*'],
        imgSrc:         ["'self'", 'data:'],
        upgradeInsecureRequests: isProd ? [] : null,
      },
    },
    crossOriginEmbedderPolicy: false,
    crossOriginOpenerPolicy: false,
    crossOriginResourcePolicy: false,
  }));
  app.use(
    cors({
      origin(origin, cb) {
        // Non-browser / direct navigation requests (e.g. /health, /api/docs) omit Origin:
        // do not emit ACAO headers, and do not fail the request with a 500 error.
        if (!origin) {
          return cb(null, !isProd);
        }
        if (isAllowedOrigin(origin)) return cb(null, true);
        cb(new Error(`Origin ${origin} not allowed by CORS`));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'x-team-session'],
      exposedHeaders: ['Set-Cookie'],
    }),
  );
  app.use(compression());
  app.use(cookieParser());
  app.use(express.json({ limit: '1mb' }));
  app.use(pinoHttp({ logger }));

  // Root redirect — visiting the API URL directly goes to docs
  app.get('/', (_req, res) => {
    res.redirect('/api/docs');
  });

  // Health check (unauthenticated)
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // OpenAPI spec + Swagger UI (unauthenticated — spec is public)
  app.get('/api/docs/openapi.json', (_req, res) => {
    import('./lib/openapi.js').then(({ openApiSpec }) => res.json(openApiSpec));
  });
  app.get('/api/docs', (_req, res) => {
    res.setHeader('Content-Type', 'text/html');
    res.send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <title>Adyapan Reports API Docs</title>
  <meta name="viewport" content="width=device-width, initial-scale=1"/>
  <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5/swagger-ui.css"/>
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
  <script>
    SwaggerUIBundle({
      url: '/api/docs/openapi.json',
      dom_id: '#swagger-ui',
      presets: [SwaggerUIBundle.presets.apis, SwaggerUIBundle.SwaggerUIStandalonePreset],
      layout: 'BaseLayout',
      deepLinking: true,
      tryItOutEnabled: true,
      withCredentials: true,
    });
  </script>
</body>
</html>`);
  });

  app.use('/api', apiLimiter, router);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
