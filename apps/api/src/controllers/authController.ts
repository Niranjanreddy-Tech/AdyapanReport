import type { Request, Response } from 'express';
import { exchangePasscode } from '../services/passcodeService.js';
import { SESSION_COOKIE, cookieOptions } from '../app.js';
import type { PasscodeExchangeBody } from '../schemas/auth.js';

export async function postPasscodeExchange(req: Request, res: Response) {
  const { passcode } = req.body as PasscodeExchangeBody;
  const ip = (req.ip ?? req.socket.remoteAddress ?? 'unknown').replace(/^::ffff:/, '');
  const result = await exchangePasscode(passcode, ip);

  // Set HttpOnly cookie — inaccessible to JavaScript (XSS-safe)
  res.cookie(SESSION_COOKIE, result.session, cookieOptions());

  res.json({
    session: result.session,   // also returned in body for clients that prefer header auth
    role: result.role,
    teamIds: result.teamIds,
    isOwner: result.isOwner,
  });
}

export async function postSignOut(_req: Request, res: Response) {
  // Clear the cookie by setting maxAge=0 with matching options
  res.clearCookie(SESSION_COOKIE, {
    path: '/',
    httpOnly: true,
    sameSite: 'none',
    secure: true,
  });
  res.json({ ok: true });
}

export async function getMe(req: Request, res: Response) {
  const p = req.principal!;
  res.json({
    userId: p.userId,
    role: p.role,
    fullName: p.fullName,
    isActive: p.isActive,
    teamIds: p.teamIds,
    isOwner: p.role === 'owner' || p.role === 'admin',
  });
}

export async function patchProfile(req: Request, res: Response) {
  const { fullName } = req.body as { fullName: string };
  await import('../lib/db.js').then(({ query }) =>
    query('update profiles set full_name = $1, updated_at = now() where id = $2', [
      fullName,
      req.principal!.userId,
    ]),
  );
  res.json({ ok: true, fullName });
}
