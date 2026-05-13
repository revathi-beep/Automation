import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { stage } = await req.json();
  if (!stage) return NextResponse.json({ error: 'stage required' }, { status: 400 });
  const db = getDb();
  db.prepare('UPDATE leads SET stage=? WHERE id=?').run(stage, parseInt(id));
  return NextResponse.json({ ok: true });
}
