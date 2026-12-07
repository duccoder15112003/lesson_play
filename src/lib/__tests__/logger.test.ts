import { describe, expect, it, vi } from 'vitest';
import { logger } from '@/lib/logger';

describe('structured logger', () => {
  it('redacts sensitive fields and outputs valid JSON without PII', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);

    logger.info('auth attempt', {
      email: 'teacher@school.edu',
      password: 'super-secret-password',
      token: 'jwt-token-value',
      nested: {
        apiKey: 'sk-ant-123',
        safeField: 'quiz',
      },
    });

    expect(logSpy).toHaveBeenCalledTimes(1);
    const serialized = String(logSpy.mock.calls[0]?.[0] ?? '');
    const parsed = JSON.parse(serialized) as {
      level: string;
      message: string;
      meta: {
        email: string;
        password: string;
        token: string;
        nested: { apiKey: string; safeField: string };
      };
    };

    expect(parsed.level).toBe('info');
    expect(parsed.meta.email).toBe('[REDACTED]');
    expect(parsed.meta.password).toBe('[REDACTED]');
    expect(parsed.meta.token).toBe('[REDACTED]');
    expect(parsed.meta.nested.apiKey).toBe('[REDACTED]');
    expect(parsed.meta.nested.safeField).toBe('quiz');

    logSpy.mockRestore();
  });
});
