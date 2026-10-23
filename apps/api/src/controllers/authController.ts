import type { Request, Response } from 'express';
import { exchangePasscode } from '../services/passcodeService.js';
import type { PasscodeExchangeBody } from '../schemas/auth.js';

export async function postPasscodeExchange(req: Request, res: Response) {
  const { passcode } = req.body as PasscodeExchangeBody;
  // Extract real IP (trust proxy is set to 1 in app.ts)
  const ip = (req.ip ?? req.socket.remoteAddress ?? 'unknown').replace(/^::ffff:/, '');
  const result = await exchangePasscode(passcode, ip);
  res.json({
    session: result.session,
    role: result.role,
    teamIds: result.teamIds,
    isOwner: result.isOwner,
  });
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
  // Body already validated by Zod (patchProfileBody schema)
  const { fullName } = req.body as { fullName: string };
  await import('../lib/db.js').then(({ query }) =>
    query('update profiles set full_name = $1, updated_at = now() where id = $2', [
      fullName,
      req.principal!.userId,
    ]),
  );
  res.json({ ok: true, fullName });
}
