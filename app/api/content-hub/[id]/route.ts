import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { name, description, data, tags } = await req.json();
  const db = getDb();
  db.prepare(
    'UPDATE content_hub_items SET name=?, description=?, data=?, tags=?, updated_at=CURRENT_TIMESTAMP WHERE id=?'
  ).run(name?.trim() ?? '', description?.trim() ?? '', JSON.stringify(data ?? {}), JSON.stringify(tags ?? []), parseInt(id));
  return NextResponse.json(db.prepare('SELECT * FROM content_hub_items WHERE id = ?').get(parseInt(id)));
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  getDb().prepare('DELETE FROM content_hub_items WHERE id = ?').run(parseInt(id));
  return NextResponse.json({ ok: true });
}
