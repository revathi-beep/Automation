import { NextResponse } from 'next/server';
import { loadTokens } from '@/lib/gmail';

export async function GET() {
  const tokens = loadTokens();
  return NextResponse.json({ connected: !!tokens?.access_token });
}
