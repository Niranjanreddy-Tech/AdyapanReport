import { describe, it, expect } from 'vitest';
import {
  AppError,
  badRequest,
  unauthorized,
  forbidden,
  notFound,
  conflict,
  serverError,
} from './errors.js';

describe('AppError helpers', () => {
  it('badRequest creates 400 with details', () => {
    const err = badRequest('invalid input', { field: 'name' });
    expect(err).toBeInstanceOf(AppError);
    expect(err.status).toBe(400);
    expect(err.code).toBe('bad_request');
    expect(err.message).toBe('invalid input');
    expect(err.details).toEqual({ field: 'name' });
  });

  it('unauthorized creates 401', () => {
    const err = unauthorized();
    expect(err.status).toBe(401);
    expect(err.code).toBe('unauthorized');
  });

  it('unauthorized accepts custom message', () => {
    const err = unauthorized('token expired');
    expect(err.message).toBe('token expired');
  });

  it('forbidden creates 403', () => {
    const err = forbidden();
    expect(err.status).toBe(403);
    expect(err.code).toBe('forbidden');
  });

  it('notFound creates 404', () => {
    const err = notFound('Team not found');
    expect(err.status).toBe(404);
    expect(err.code).toBe('not_found');
    expect(err.message).toBe('Team not found');
  });

  it('conflict creates 409 with details', () => {
    const err = conflict('Already submitted', { reportId: 'r1' });
    expect(err.status).toBe(409);
    expect(err.code).toBe('conflict');
    expect(err.details).toEqual({ reportId: 'r1' });
  });

  it('serverError creates 500', () => {
    const err = serverError('DB failure');
    expect(err.status).toBe(500);
    expect(err.code).toBe('server_error');
  });

  it('AppError is instanceof Error', () => {
    expect(badRequest('test')).toBeInstanceOf(Error);
  });
});
