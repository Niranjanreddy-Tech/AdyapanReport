import { query } from '../lib/db.js';
import { logger } from '../lib/logger.js';
import { broadcastNotification, broadcastUnreadCount } from '../controllers/sseController.js';
import { kolkataBusinessDate } from '../lib/datetime.js';

export interface Notification {
  id: string;
  team_id: string | null;
  report_id: string | null;
  type: string;
  title: string;
  body: string | null;
  is_read: boolean;
  created_at: string;
  // joined
  team_name?: string;
}

export async function createNotification(params: {
  teamId: string | null;
  reportId?: string | null;
  type: string;
  title: string;
  body?: string;
}): Promise<void> {
  try {
    const rows = await query<{ id: string; team_id: string | null; type: string; title: string; body: string | null; is_read: boolean; created_at: string }>(
      `insert into notifications (team_id, report_id, type, title, body)
       values ($1, $2, $3, $4, $5) returning *`,
      [params.teamId, params.reportId ?? null, params.type, params.title, params.body ?? null],
    );
    // Broadcast to connected SSE clients immediately
    if (rows[0]) {
      broadcastNotification(rows[0] as Record<string, unknown>);
      void broadcastUnreadCount();
    }
  } catch (err) {
    logger.warn({ err }, 'failed to create notification');
  }
}

export async function listNotifications(opts: {
  unreadOnly?: boolean;
  limit?: number;
}): Promise<Notification[]> {
  const limit = opts.limit ?? 50;
  const rows = await query<Notification>(
    `select n.*, t.name as team_name
     from notifications n
     left join teams t on t.id = n.team_id
     ${opts.unreadOnly ? 'where n.is_read = false' : ''}
     order by n.created_at desc
     limit $1`,
    [limit],
  );
  return rows;
}

export async function getUnreadCount(): Promise<number> {
  const rows = await query<{ cnt: string }>(
    'select count(*)::text as cnt from notifications where is_read = false',
  );
  return Number(rows[0]?.cnt ?? 0);
}

export async function markRead(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  await query('update notifications set is_read = true where id = any($1)', [ids]);
}

export async function markAllRead(): Promise<void> {
  await query('update notifications set is_read = true where is_read = false');
}

export async function deleteNotifications(ids?: string[]): Promise<void> {
  if (ids && ids.length > 0) {
    await query('delete from notifications where id = any($1)', [ids]);
  } else {
    await query('delete from notifications');
  }
}
