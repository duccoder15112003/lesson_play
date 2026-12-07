import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import {
  AssignmentServiceError,
  submitStudentAssignment,
} from '@/features/assignments/service';
import { problemResponse } from '@/lib/problem-details';

interface RouteContext {
  params: Promise<{ code: string }>;
}

function deriveRateLimitClientKey(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  const firstForwarded = forwarded?.split(',')[0]?.trim();
  const realIp = request.headers.get('x-real-ip')?.trim();
  const raw = firstForwarded || realIp || 'anonymous-client';
  // Hash client IP so rate-limit keys never store raw PII/IP addresses
  return crypto.createHash('sha256').update(raw).digest('hex').slice(0, 16);
}

export async function POST(
  request: Request,
  context: RouteContext
): Promise<Response> {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return problemResponse({
      slug: 'invalid-json',
      title: 'Invalid JSON body',
      status: 400,
      detail: 'Request body must be valid JSON.',
      code: 'INVALID_JSON',
    });
  }

  const { code } = await context.params;
  const clientKey = deriveRateLimitClientKey(request);

  try {
    const result = await submitStudentAssignment(code, rawBody, clientKey);
    return NextResponse.json(result, {
      status: 201,
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (err) {
    if (err instanceof AssignmentServiceError) {
      return problemResponse(err.problem, err.headers);
    }
    return problemResponse({
      slug: 'internal-error',
      title: 'Internal server error',
      status: 500,
      detail: 'Unable to record assignment submission.',
      code: 'INTERNAL_ERROR',
    });
  }
}
