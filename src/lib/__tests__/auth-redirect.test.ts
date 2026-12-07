import { describe, expect, it } from 'vitest';
import { sanitizeInternalRedirectPath } from '@/features/auth/redirect';

describe('sanitizeInternalRedirectPath', () => {
  it('allows safe relative internal paths with query strings', () => {
    expect(sanitizeInternalRedirectPath('/myactivities')).toBe('/myactivities');
    expect(sanitizeInternalRedirectPath('/en/create?template=quiz')).toBe(
      '/en/create?template=quiz'
    );
  });

  it('rejects protocol-relative, absolute external, and backslash URLs', () => {
    expect(sanitizeInternalRedirectPath('//evil.example/phish')).toBe('/myactivities');
    expect(sanitizeInternalRedirectPath('https://evil.example/phish')).toBe('/myactivities');
    expect(sanitizeInternalRedirectPath('/\\evil.example')).toBe('/myactivities');
    expect(sanitizeInternalRedirectPath('javascript:alert(1)')).toBe('/myactivities');
    expect(sanitizeInternalRedirectPath(null)).toBe('/myactivities');
  });
});
