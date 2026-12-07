const DEFAULT_POST_AUTH_PATH = '/myactivities';

/**
 * Ensures post-auth redirect targets are strictly internal relative paths
 * to prevent open-redirect vulnerabilities.
 */
export function sanitizeInternalRedirectPath(
  rawNext: string | null | undefined
): string {
  if (typeof rawNext !== 'string') {
    return DEFAULT_POST_AUTH_PATH;
  }
  const trimmed = rawNext.trim();
  if (
    trimmed.length === 0 ||
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('\\')
  ) {
    return DEFAULT_POST_AUTH_PATH;
  }

  try {
    const parsed = new URL(trimmed, 'http://localhost');
    if (parsed.origin !== 'http://localhost') {
      return DEFAULT_POST_AUTH_PATH;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return DEFAULT_POST_AUTH_PATH;
  }
}
