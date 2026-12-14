import { createApp } from './app.js';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { query } from './lib/db.js';

const app = createApp();

// Export Express app for Vercel Serverless / Express runtime
export default app;

if (!process.env.VERCEL) {
  const server = app.listen(env.PORT, () => {
    logger.info(`API listening on port ${env.PORT} (${env.NODE_ENV})`);
  });

  // Purge old read notifications once a day (L9 — keeps the table lean)
  const PURGE_INTERVAL_MS = 24 * 60 * 60_000;
  setInterval(() => {
    query<{ purge_old_notifications: number }>('select purge_old_notifications(30)')
      .then((rows) =>
        logger.info({ deleted: rows[0]?.purge_old_notifications ?? 0 }, 'notification purge complete'),
      )
      .catch((err: unknown) => logger.warn({ err }, 'notification purge failed'));
  }, PURGE_INTERVAL_MS);

  process.on('SIGTERM', () => {
    logger.info('SIGTERM received, shutting down');
    server.close(() => process.exit(0));
  });
  process.on('unhandledRejection', (reason) => {
    logger.error({ reason }, 'unhandled promise rejection');
  });
}
