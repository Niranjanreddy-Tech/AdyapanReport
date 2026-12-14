import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { forbidden, unauthorized } from '../lib/errors.js';
import { getSupabaseAdmin } from '../lib/supabase.js';
import { query } from '../lib/db.js';
import { verifyTeamSession } from '../lib/sessionToken.js';
import { SESSION_COOKIE } from '../app.js';
import type { AppRole, AuthPrincipal } from '../types/domain.js';

function bearer(req: Request): string | null {
  const h = req.headers.authorization;
  if (!h || !h.startsWith('Bearer ')) return null;
  return h.slice('Bearer '.length).trim();
}

async function buildPrincipalFromProfile(
  userId: string,
  accessToken?: string,
): Promise<AuthPrincipal> {
  // Read the profile + memberships directly via Postgres so this works for
  // both Supabase Auth users and system (passcode) identities.
  const profiles = await query<{
    id: string;
    full_name: string | null;
    role: AppRole;
    is_active: boolean;
  }>('select id, full_name, role, is_active from profiles where id = $1 limit 1', [userId]);

  const profile = profiles[0];
  if (!profile) throw unauthorized('Profile not found');
  if (!profile.is_active) throw forbidden('Account is inactive');

  const memberships = await query<{ team_id: string }>(
    'select team_id from team_memberships where user_id = $1',
    [userId],
  );

  return {
    userId: profile.id,
    role: profile.role,
    isActive: profile.is_active,
    fullName: profile.full_name,
    teamIds: memberships.map((m) => m.team_id),
    accessToken,
  };
}

/**
 * Resolves the request principal from either:
 *  1. A team-session token (header: x-team-session) issued via passcode exchange
 *  2. A Supabase user JWT (Authorization: Bearer <jwt>)
 */
export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    // Priority: 1. HttpOnly cookie, 2. x-team-session header, 3. Bearer token
    const cookieToken = (req.cookies as Record<string, string>)?.[SESSION_COOKIE];
    const headerToken = req.headers['x-team-session'];
    const teamSessionToken = cookieToken ?? (typeof headerToken === 'string' ? headerToken : null);

    if (teamSessionToken && teamSessionToken.length > 0) {
      const claims = verifyTeamSession(teamSessionToken);
      const principal = await buildPrincipalFromProfile(claims.sub);
      principal.teamIds = Array.from(new Set([...principal.teamIds, ...claims.teamIds]));
      req.principal = principal;
      return next();
    }

    const token = bearer(req);
    if (!token) throw unauthorized();

    let userId: string;
    try {
      if (!env.SUPABASE_JWT_SECRET) throw new Error('missing jwt secret');
      const decoded = jwt.verify(token, env.SUPABASE_JWT_SECRET) as { sub?: string };
      if (!decoded.sub) throw new Error('missing sub');
      userId = decoded.sub;
    } catch {
      // Fall back to asking Supabase to validate the token (if configured).
      const admin = getSupabaseAdmin();
      if (!admin) throw unauthorized('Invalid or expired token');
      const { data, error } = await admin.auth.getUser(token);
      if (error || !data.user) throw unauthorized('Invalid or expired token');
      userId = data.user.id;
    }

    req.principal = await buildPrincipalFromProfile(userId, token);
    next();
  } catch (err) {
    next(err);
  }
}

/** Require an authenticated principal (use after authenticate). */
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  if (!req.principal) return next(unauthorized());
  next();
}

/** Require one of the given roles. */
export function requireRole(...roles: AppRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.principal) return next(unauthorized());
    if (!roles.includes(req.principal.role)) {
      return next(forbidden('Insufficient role for this action'));
    }
    next();
  };
}

/** Owner/admin only. */
export const requireOwnerAdmin = requireRole('owner', 'admin');

/** Verify the principal may act for a given team id. */
export function assertTeamAccess(principal: AuthPrincipal, teamId: string): void {
  if (principal.role === 'owner' || principal.role === 'admin') return;
  if (!principal.teamIds.includes(teamId)) {
    throw forbidden('You are not authorized to report for this team');
  }
}
