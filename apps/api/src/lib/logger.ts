import { pino } from 'pino';
import { isProd } from '../config/env.js';

/**
 * Structured logger. Redacts anything that could carry secrets or sensitive
 * report content so tokens/passcodes/answers never reach the logs.
 */
export const logger = pino({
  level: isProd ? 'info' : 'debug',
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'passcode',
      'password',
      'token',
      'answers',
      '*.passcode',
      '*.password',
      '*.token',
    ],
    censor: '[redacted]',
  },
  transport:
    isProd || Boolean(process.env.VERCEL)
      ? undefined
      : {
          target: 'pino-pretty',
          options: { colorize: true, translateTime: 'SYS:standard', ignore: 'pid,hostname' },
        },
});
