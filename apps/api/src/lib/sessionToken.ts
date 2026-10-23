import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import type { AppRole } from '../types/domain.js';

/**
 * Exchanged team-session token issued after a successful passcode exchange.
 * It is short lived, signed with SESSION_SECRET, and references a real
 * profile id. Authorization is still verified server-side on every request;
 * the passcode is NOT a database bypass.
 */
export interface TeamSessionClaims {
  sub: string; // profile id
  role: AppRole;
  teamIds: string[];
  kind: 'team_session';
}

const TTL_SECONDS = 60 * 60 * 8; // 8h working session

export function signTeamSession(claims: TeamSessionClaims): string {
  return jwt.sign(claims, env.SESSION_SECRET, { expiresIn: TTL_SECONDS });
}

export function verifyTeamSession(token: string): TeamSessionClaims {
  const decoded = jwt.verify(token, env.SESSION_SECRET) as TeamSessionClaims;
  if (decoded.kind !== 'team_session') {
    throw new Error('Invalid session kind');
  }
  return decoded;
}
