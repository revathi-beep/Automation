import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ stepId: string }> }
) {
  const { stepId } = await params;
  const db = getDb();
  const { channel, delay_days, subject, body } = await req.json();
  db.prepare(
    'UPDATE sequence_steps SET channel=?, delay_days=?, subject=?, body=? WHERE id=?'
  ).run(channel, delay_days ?? 0, subject?.trim() || '', body?.trim() || '', parseInt(stepId));
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ stepId: string }> }
) {
  const { stepId } = await params;
  const db = getDb();
  db.prepare('DELETE FROM sequence_steps WHERE id=?').run(parseInt(stepId));
  return NextResponse.json({ ok: true });
}
