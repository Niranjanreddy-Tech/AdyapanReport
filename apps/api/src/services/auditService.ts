import { query } from '../lib/db.js';
import { logger } from '../lib/logger.js';

/** Records a privileged action. Never store sensitive report answer content. */
export async function recordAudit(params: {
  actorUserId: string | null;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  try {
    await query(
      `insert into audit_logs (actor_user_id, action, resource_type, resource_id, metadata)
       values ($1, $2, $3, $4, $5)`,
      [
        params.actorUserId,
        params.action,
        params.resourceType,
        params.resourceId ?? null,
        JSON.stringify(params.metadata ?? {}),
      ],
    );
  } catch (err) {
    // Auditing must not break the request; log and continue.
    logger.warn({ err, action: params.action }, 'failed to write audit log');
  }
}
