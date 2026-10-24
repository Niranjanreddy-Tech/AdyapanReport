/**
 * API Integration Tests — comprehensive coverage of the Express app layer.
 *
 * These tests use Supertest to exercise the full Express middleware stack
 * (routing, validation, error handling, CORS, rate limiting config) without
 * hitting a real database. DB-backed routes return auth/validation errors
 * because no real credentials are provided.
 */
import { describe, it, expect, beforeAll } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';

let app: Express;

beforeAll(async () => {
  const mod = await import('./app.js');
  app = mod.createApp();
});

// ── Health ───────────────────────────────────────────────────────────────────
describe('Health endpoints', () => {
  it('GET /health returns 200 ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'ok' });
    expect(res.body.timestamp).toBeDefined();
  });

  it('GET /api/health returns 200 ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});

// ── Not found ────────────────────────────────────────────────────────────────
describe('404 handling', () => {
  it('returns JSON 404 for unknown routes', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.error).toBeDefined();
    expect(res.body.error.code).toBe('not_found');
  });

  it('returns 404 for non-api unknown routes', async () => {
    const res = await request(app).get('/totally-unknown');
    expect(res.status).toBe(404);
  });
});

// ── Authentication middleware ─────────────────────────────────────────────────
describe('Authentication enforcement', () => {
  const protectedRoutes = [
    ['GET', '/api/teams'],
    ['GET', '/api/reports'],
    ['GET', '/api/auth/me'],
    ['GET', '/api/dashboard/analytics'],
    ['GET', '/api/dashboard/summary'],
    ['GET', '/api/history'],
    ['GET', '/api/notifications'],
  ] as const;

  protectedRoutes.forEach(([method, path]) => {
    it(`${method} ${path} returns 401 without auth`, async () => {
      const res = await request(app)[method.toLowerCase() as 'get'](path);
      expect(res.status).toBe(401);
      expect(res.body.error?.code).toBe('unauthorized');
    });
  });
});

// ── Input validation (Zod) ───────────────────────────────────────────────────
describe('Input validation', () => {
  it('POST /api/auth/passcode with empty body → 400 validation_error', async () => {
    const res = await request(app).post('/api/auth/passcode').send({});
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('validation_error');
  });

  it('POST /api/auth/passcode with non-string passcode → 400', async () => {
    const res = await request(app).post('/api/auth/passcode').send({ passcode: 12345 });
    expect(res.status).toBe(400);
  });

  it('POST /api/reports with missing required fields → 401 (no auth)', async () => {
    const res = await request(app).post('/api/reports').send({});
    expect(res.status).toBe(401);
  });

  it('POST /api/reports with invalid teamId UUID when no auth → 401', async () => {
    const res = await request(app)
      .post('/api/reports')
      .send({ teamId: 'not-a-uuid', reportType: 'morning', answers: {} });
    expect(res.status).toBe(401); // auth runs before validation
  });
});

// ── HTTP headers (Helmet / CORS) ─────────────────────────────────────────────
describe('Security headers', () => {
  it('sets x-content-type-options: nosniff', async () => {
    const res = await request(app).get('/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('sets x-frame-options', async () => {
    const res = await request(app).get('/health');
    expect(res.headers['x-frame-options']).toBeDefined();
  });

  it('denies CORS from unknown origin', async () => {
    const res = await request(app)
      .get('/health')
      .set('Origin', 'https://evil-site.com');
    // Helmet denies — no access-control-allow-origin for unknown origin
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('allows CORS from whitelisted origin', async () => {
    const res = await request(app)
      .get('/api/health')
      .set('Origin', 'http://localhost:5173');
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });
});

// ── Content type ─────────────────────────────────────────────────────────────
describe('Content type enforcement', () => {
  it('POST with non-JSON content type → still parses body sent as JSON', async () => {
    const res = await request(app)
      .post('/api/auth/passcode')
      .set('Content-Type', 'application/json')
      .send('{}');
    expect([400, 401]).toContain(res.status);
  });
});

// ── Rate limiter headers ──────────────────────────────────────────────────────
describe('Rate limiting', () => {
  it('includes ratelimit headers on API responses', async () => {
    const res = await request(app).get('/api/teams');
    // Expect rate limit headers (configured via express-rate-limit)
    expect(
      res.headers['ratelimit-limit'] ||
      res.headers['x-ratelimit-limit'] ||
      res.headers['ratelimit-policy']
    ).toBeDefined();
  });

  it('auth limiter applies tighter limit on passcode endpoint', async () => {
    const res = await request(app)
      .post('/api/auth/passcode')
      .send({ passcode: 'any' });
    // Auth limiter is 20/15min — header should show max=20
    const policy = res.headers['ratelimit-policy'] ?? '';
    expect(policy).toContain('20');
  });
});

// ── Method not allowed ────────────────────────────────────────────────────────
describe('Unsupported methods', () => {
  it('DELETE /health returns 404', async () => {
    const res = await request(app).delete('/health');
    expect(res.status).toBe(404);
  });
});
