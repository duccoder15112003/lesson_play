type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const REDACTED_KEYS = new Set([
  'password',
  'pass',
  'token',
  'accesstoken',
  'refreshtoken',
  'secret',
  'authorization',
  'cookie',
  'apikey',
  'service_role_key',
  'servicerolekey',
  'email',
  'supabase_service_role_key',
  'anthropic_api_key',
  'gemini_api_key',
]);

function sanitizeValue(value: unknown, depth = 0): unknown {
  if (depth > 4) {
    return '[TRUNCATED]';
  }
  if (value === null || value === undefined) {
    return value;
  }
  if (value instanceof Error) {
    return {
      name: value.name,
      message: value.message,
    };
  }
  if (Array.isArray(value)) {
    return value.slice(0, 25).map((item) => sanitizeValue(item, depth + 1));
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      const normalizedKey = key.toLowerCase();
      if (REDACTED_KEYS.has(normalizedKey)) {
        out[key] = '[REDACTED]';
      } else {
        out[key] = sanitizeValue(entry, depth + 1);
      }
    }
    return out;
  }
  return value;
}

function writeLog(
  level: LogLevel,
  message: string,
  meta?: Record<string, unknown>
): void {
  const payload = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...(meta !== undefined ? { meta: sanitizeValue(meta) } : {}),
  };

  const line = JSON.stringify(payload);
  if (level === 'error') {
    console.error(line);
  } else if (level === 'warn') {
    console.warn(line);
  } else {
    console.log(line);
  }
}

export const logger = {
  debug(message: string, meta?: Record<string, unknown>): void {
    writeLog('debug', message, meta);
  },
  info(message: string, meta?: Record<string, unknown>): void {
    writeLog('info', message, meta);
  },
  warn(message: string, meta?: Record<string, unknown>): void {
    writeLog('warn', message, meta);
  },
  error(message: string, meta?: Record<string, unknown>): void {
    writeLog('error', message, meta);
  },
};
