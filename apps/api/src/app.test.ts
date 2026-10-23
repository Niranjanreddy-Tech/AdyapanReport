import { describe, expect, it, beforeAll } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';

let app: Express;

beforeAll(async () => {
  // Imported after setupEnv has populated process.env
  const mod = await import('./app.js');
  app = mod.createApp();
});

describe('API integration', () => {
  it('health check returns ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('api health check returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
  });

  it('rejects unauthenticated access to protected routes', async () => {
    const res = await request(app).get('/api/teams');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('unauthorized');
  });

  it('rejects unknown routes with 404 json', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.error).toBeDefined();
  });

  it('validates passcode exchange body', async () => {
    const res = await request(app).post('/api/auth/passcode').send({});
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('validation_error');
  });
});
