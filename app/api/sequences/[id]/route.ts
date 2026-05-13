import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();
  const sequence = db.prepare('SELECT * FROM sequences WHERE id=?').get(parseInt(id));
  if (!sequence) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const steps = db.prepare('SELECT * FROM sequence_steps WHERE sequence_id=? ORDER BY delay_days, id').all(parseInt(id));
  const enrollments = db.prepare(`
    SELECT se.*, l.name as lead_name, l.company_name as lead_company, l.email as lead_email
    FROM sequence_enrollments se
    JOIN leads l ON se.lead_id = l.id
    WHERE se.sequence_id=? AND se.status != 'removed'
    ORDER BY se.enrolled_at DESC
  `).all(parseInt(id));
  return NextResponse.json({ sequence, steps, enrollments });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();
  const { name, description } = await req.json();
  db.prepare('UPDATE sequences SET name=?, description=? WHERE id=?').run(name, description, parseInt(id));
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();
  db.prepare('DELETE FROM sequence_enrollments WHERE sequence_id=?').run(parseInt(id));
  db.prepare('DELETE FROM sequence_steps WHERE sequence_id=?').run(parseInt(id));
  db.prepare('DELETE FROM sequences WHERE id=?').run(parseInt(id));
  return NextResponse.json({ ok: true });
}
