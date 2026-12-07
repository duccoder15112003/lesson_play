import { NextResponse } from 'next/server';
import { isSupabaseConfigured } from '@/lib/env';

export async function GET(): Promise<NextResponse> {
  return NextResponse.json(
    {
      status: 'ok',
      timestamp: new Date().toISOString(),
      supabaseConfigured: isSupabaseConfigured(),
    },
    { status: 200 }
  );
}
