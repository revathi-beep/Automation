import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();
  const { channel, delay_days, subject, body } = await req.json();
  if (!body?.trim()) return NextResponse.json({ error: 'Body required' }, { status: 400 });
  const result = db.prepare(
    'INSERT INTO sequence_steps (sequence_id, channel, delay_days, subject, body) VALUES (?, ?, ?, ?, ?)'
  ).run(parseInt(id), channel || 'email', delay_days ?? 0, subject?.trim() || '', body.trim());
  const row = db.prepare('SELECT * FROM sequence_steps WHERE id=?').get(result.lastInsertRowid);
  return NextResponse.json(row, { status: 201 });
}
