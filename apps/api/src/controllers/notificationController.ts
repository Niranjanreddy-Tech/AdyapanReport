import type { Request, Response } from 'express';
import {
  listNotifications,
  getUnreadCount,
  markRead,
  markAllRead,
} from '../services/notificationService.js';

export async function getNotifications(req: Request, res: Response) {
  const unreadOnly = req.query.unreadOnly === 'true';
  const limit = Math.min(Number(req.query.limit ?? 50), 100);
  const notifications = await listNotifications({ unreadOnly, limit });
  const unreadCount = await getUnreadCount();
  res.json({ notifications, unreadCount });
}

export async function patchMarkRead(req: Request, res: Response) {
  const { ids, all } = req.body as { ids?: string[]; all?: boolean };
  if (all) {
    await markAllRead();
  } else if (Array.isArray(ids) && ids.length > 0) {
    await markRead(ids);
  }
  res.json({ ok: true });
}
