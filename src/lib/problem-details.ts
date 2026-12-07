import { BRAND } from '@/config/brand';

export interface ProblemDetails {
  type: string;
  title: string;
  status: number;
  detail: string;
  code: string;
  instance?: string;
  errors?: Record<string, string[]>;
}

export interface CreateProblemDetailsOptions {
  slug: string;
  title: string;
  status: number;
  detail: string;
  code: string;
  instance?: string;
  errors?: Record<string, string[]>;
}

export function createProblemDetails(
  options: CreateProblemDetailsOptions
): ProblemDetails {
  const cleanSlug = options.slug.replace(/^\/+/, '');
  return {
    type: `${BRAND.problemBaseUrl}/${cleanSlug}`,
    title: options.title,
    status: options.status,
    detail: options.detail,
    code: options.code,
    ...(options.instance !== undefined ? { instance: options.instance } : {}),
    ...(options.errors !== undefined ? { errors: options.errors } : {}),
  };
}

export function problemResponse(
  options: CreateProblemDetailsOptions,
  headers?: Record<string, string>
): Response {
  const body = createProblemDetails(options);
  return new Response(JSON.stringify(body), {
    status: options.status,
    headers: {
      'Content-Type': 'application/problem+json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...headers,
    },
  });
}
