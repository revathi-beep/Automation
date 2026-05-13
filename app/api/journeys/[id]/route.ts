import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();
  const { type, source, page, description, duration_minutes, occurred_at } = await req.json();
  db.prepare(
    'UPDATE journey_touchpoints SET type=?, source=?, page=?, description=?, duration_minutes=?, occurred_at=? WHERE id=?'
  ).run(type, source || '', page || '', description || '', duration_minutes ?? null, occurred_at, parseInt(id));
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();
  db.prepare('DELETE FROM journey_touchpoints WHERE id=?').run(parseInt(id));
  return NextResponse.json({ ok: true });
}
