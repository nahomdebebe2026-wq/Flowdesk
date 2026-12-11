/**
 * Structured Logger for Flowdesk Backend
 */

export interface LogPayload {
  level: 'info' | 'warn' | 'error' | 'debug';
  message: string;
  context?: string;
  meta?: Record<string, unknown>;
  timestamp?: string;
}

export const logger = {
  info: (message: string, context = 'SERVER', meta?: Record<string, unknown>) => {
    outputLog({ level: 'info', message, context, meta });
  },
  warn: (message: string, context = 'SERVER', meta?: Record<string, unknown>) => {
    outputLog({ level: 'warn', message, context, meta });
  },
  error: (message: string, context = 'SERVER', meta?: Record<string, unknown>) => {
    outputLog({ level: 'error', message, context, meta });
  },
  debug: (message: string, context = 'SERVER', meta?: Record<string, unknown>) => {
    if (process.env.NODE_ENV !== 'production') {
      outputLog({ level: 'debug', message, context, meta });
    }
  }
};

function outputLog(payload: LogPayload) {
  const timestamp = new Date().toISOString();
  const formatted = JSON.stringify({
    timestamp,
    level: payload.level.toUpperCase(),
    context: payload.context,
    message: payload.message,
    ...(payload.meta ? { meta: payload.meta } : {})
  });

  if (payload.level === 'error') {
    console.error(formatted);
  } else if (payload.level === 'warn') {
    console.warn(formatted);
  } else {
    console.log(formatted);
  }
}
