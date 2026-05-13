import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();
  const existing = db.prepare('SELECT * FROM tasks WHERE id=?').get(parseInt(id)) as Record<string, unknown> | undefined;
  if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const body = await req.json();
  db.prepare(
    `UPDATE tasks SET title=?, description=?, due_date=?, due_time=?, completed=?, color=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`
  ).run(
    body.title       ?? existing.title,
    body.description ?? existing.description,
    'due_date'  in body ? body.due_date  : existing.due_date,
    'due_time'  in body ? body.due_time  : existing.due_time,
    'completed' in body ? body.completed : existing.completed,
    body.color       ?? existing.color,
    parseInt(id)
  );
  return NextResponse.json(db.prepare('SELECT * FROM tasks WHERE id=?').get(parseInt(id)));
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  getDb().prepare('DELETE FROM tasks WHERE id=?').run(parseInt(id));
  return NextResponse.json({ ok: true });
}
