import { NextResponse } from 'next/server';
import { ActivityServiceError, listTags } from '@/features/activities/service';
import { problemResponse } from '@/lib/problem-details';

export async function GET(): Promise<Response> {
  try {
    const tags = await listTags();
    return NextResponse.json({ tags }, { status: 200 });
  } catch (err) {
    if (err instanceof ActivityServiceError) {
      return problemResponse(err.problem);
    }
    return problemResponse({
      slug: 'internal-error',
      title: 'Internal server error',
      status: 500,
      detail: 'Unable to load tags catalog.',
      code: 'INTERNAL_ERROR',
    });
  }
}
