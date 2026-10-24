import { describe, it, expect, vi } from 'vitest';
import type { Request, Response, NextFunction } from 'express';
import { asyncHandler } from './asyncHandler.js';
import { errorHandler, notFoundHandler } from './error.js';
import { AppError } from '../lib/errors.js';
import { ZodError, z } from 'zod';
import { validate } from './validate.js';

// ── asyncHandler ────────────────────────────────────────────────────────────
describe('asyncHandler', () => {
  it('calls next(err) when the handler rejects', async () => {
    const err = new Error('async boom');
    const handler = asyncHandler(async () => { throw err; });
    const next = vi.fn();
    await handler({} as Request, {} as Response, next);
    expect(next).toHaveBeenCalledWith(err);
  });

  it('does not call next when handler resolves', async () => {
    const handler = asyncHandler(async (_req, res) => {
      (res as unknown as { json: (v: unknown) => void }).json({ ok: true });
    });
    const next = vi.fn();
    const res = { json: vi.fn() } as unknown as Response;
    await handler({} as Request, res, next);
    expect(next).not.toHaveBeenCalled();
  });
});

// ── errorHandler ────────────────────────────────────────────────────────────
describe('errorHandler', () => {
  function makeRes() {
    const json = vi.fn();
    const status = vi.fn().mockReturnThis();
    return { json, status, body: null } as unknown as Response & { json: typeof json; status: typeof status };
  }

  it('handles AppError correctly', () => {
    const res = makeRes();
    const err = new AppError(404, 'not_found', 'Thing not found');
    errorHandler(err, {} as Request, res, vi.fn() as NextFunction);
    expect((res as unknown as { status: ReturnType<typeof vi.fn> }).status).toHaveBeenCalledWith(404);
    expect((res as unknown as { json: ReturnType<typeof vi.fn> }).json).toHaveBeenCalledWith(
      expect.objectContaining({ error: expect.objectContaining({ code: 'not_found' }) }),
    );
  });

  it('handles ZodError as 400 validation_error', () => {
    const res = makeRes();
    const zodErr = z.string().safeParse(42).error!;
    errorHandler(zodErr as ZodError, {} as Request, res, vi.fn() as NextFunction);
    expect((res as unknown as { status: ReturnType<typeof vi.fn> }).status).toHaveBeenCalledWith(400);
    const call = (res as unknown as { json: ReturnType<typeof vi.fn> }).json.mock.calls[0][0];
    expect(call.error.code).toBe('validation_error');
    expect(Array.isArray(call.error.details)).toBe(true);
  });

  it('handles unknown errors as 500', () => {
    const res = makeRes();
    errorHandler(new Error('boom'), {} as Request, res, vi.fn() as NextFunction);
    expect((res as unknown as { status: ReturnType<typeof vi.fn> }).status).toHaveBeenCalledWith(500);
  });
});

// ── notFoundHandler ─────────────────────────────────────────────────────────
describe('notFoundHandler', () => {
  it('returns 404 with not_found code', () => {
    const json = vi.fn();
    const status = vi.fn().mockReturnThis();
    const res = { json, status } as unknown as Response;
    notFoundHandler({} as Request, res);
    expect(status).toHaveBeenCalledWith(404);
    expect(json).toHaveBeenCalledWith(
      expect.objectContaining({ error: expect.objectContaining({ code: 'not_found' }) }),
    );
  });
});

// ── validate middleware ──────────────────────────────────────────────────────
describe('validate middleware', () => {
  it('passes valid body through and replaces req.body', () => {
    const schema = z.object({ name: z.string().min(1) });
    const mw = validate({ body: schema });
    const req = { body: { name: 'Rupesh', extra: 'ignored' } } as Request;
    const next = vi.fn();
    mw(req, {} as Response, next);
    expect(next).toHaveBeenCalledWith(); // no error arg
    expect(req.body).toEqual({ name: 'Rupesh' }); // Zod strips extra keys
  });

  it('calls next(ZodError) on invalid body', () => {
    const schema = z.object({ name: z.string().min(1) });
    const mw = validate({ body: schema });
    const req = { body: { name: '' } } as Request;
    const next = vi.fn();
    mw(req, {} as Response, next);
    expect(next).toHaveBeenCalledWith(expect.any(ZodError));
  });

  it('validates query params', () => {
    const schema = z.object({ page: z.coerce.number().int().min(1).default(1) });
    const mw = validate({ query: schema });
    const req = { query: { page: '3' } } as unknown as Request;
    const next = vi.fn();
    mw(req, {} as Response, next);
    expect(next).toHaveBeenCalledWith();
  });
});
