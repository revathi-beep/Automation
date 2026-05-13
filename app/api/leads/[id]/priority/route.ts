import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { priority } = await req.json();
  if (!['high', 'medium', 'low'].includes(priority)) {
    return NextResponse.json({ error: 'Invalid priority' }, { status: 400 });
  }
  const db = getDb();
  db.prepare('UPDATE leads SET priority = ? WHERE id = ?').run(priority, parseInt(id));
  return NextResponse.json({ ok: true });
}
