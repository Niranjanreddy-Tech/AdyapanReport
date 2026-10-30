/**
 * Server-Sent Events endpoint for real-time notifications.
 *
 * GET /api/notifications/stream  (owner/admin only, authenticated)
 *
 * Keeps an open HTTP connection and pushes new notification events whenever
 * they are created. Falls back gracefully for clients that don't support SSE.
 * Each client registers itself; broadcasts happen when `emitNotification` is
 * called from the notification service.
 */
import type { Request, Response } from 'express';
import { getUnreadCount, listNotifications } from '../services/notificationService.js';
import { logger } from '../lib/logger.js';

/** Active SSE clients: principalId → Response */
const clients = new Map<string, Set<Response>>();

/** Called by notificationService after inserting a new notification row. */
export function broadcastNotification(notification: Record<string, unknown>): void {
  const payload = JSON.stringify({ type: 'notification', data: notification });
  let sent = 0;
  for (const [, resSet] of clients) {
    for (const res of resSet) {
      try {
        res.write(`data: ${payload}\n\n`);
        sent++;
      } catch {
        // client disconnected — will be cleaned up on 'close' event
      }
    }
  }
  if (sent > 0) logger.debug({ sent }, 'SSE notification broadcast');
}

/** Sends an unread-count update to all connected owner/admin clients. */
export async function broadcastUnreadCount(): Promise<void> {
  try {
    const count = await getUnreadCount();
    const payload = JSON.stringify({ type: 'unread_count', data: { count } });
    for (const [, resSet] of clients) {
      for (const res of resSet) {
        try { res.write(`data: ${payload}\n\n`); } catch { /* ignore */ }
      }
    }
  } catch {
    // non-critical
  }
}

/** Broadcast notification deletion or clear to connected clients */
export function broadcastNotificationsCleared(ids?: string[]): void {
  const payload = JSON.stringify({ type: 'notifications_cleared', data: { ids: ids ?? null } });
  for (const [, resSet] of clients) {
    for (const res of resSet) {
      try { res.write(`data: ${payload}\n\n`); } catch { /* ignore */ }
    }
  }
}

export async function streamNotifications(req: Request, res: Response): Promise<void> {
  const principalId = req.principal!.userId;

  // SSE headers
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // disable Nginx buffering
  res.flushHeaders();

  // Register client
  if (!clients.has(principalId)) clients.set(principalId, new Set());
  clients.get(principalId)!.add(res);
  logger.debug({ principalId, total: clients.size }, 'SSE client connected');

  // Send initial payload (unread count + last 10 notifications)
  try {
    const [notifRows, unreadCount] = await Promise.all([
      listNotifications({ limit: 10 }),
      getUnreadCount(),
    ]);
    res.write(`data: ${JSON.stringify({ type: 'init', data: { notifications: notifRows, unreadCount } })}\n\n`);
  } catch {
    // non-critical
  }

  // Heartbeat every 25 seconds to keep the connection alive through proxies
  const heartbeat = setInterval(() => {
    try { res.write(': heartbeat\n\n'); } catch { clearInterval(heartbeat); }
  }, 25_000);

  // Cleanup on disconnect
  req.on('close', () => {
    clearInterval(heartbeat);
    clients.get(principalId)?.delete(res);
    if (clients.get(principalId)?.size === 0) clients.delete(principalId);
    logger.debug({ principalId }, 'SSE client disconnected');
  });
}
