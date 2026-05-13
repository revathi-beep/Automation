import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const db = getDb();
  const { id } = await params;
  const { name, category, description, subject, body, cta_buttons, attachments } = await req.json();
  db.prepare(
    'UPDATE custom_templates SET name=?, category=?, description=?, subject=?, body=?, cta_buttons=?, attachments=? WHERE id=?'
  ).run(name, category, description, subject, body, cta_buttons || '[]', attachments || '[]', id);
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const db = getDb();
  const { id } = await params;
  db.prepare('DELETE FROM custom_templates WHERE id=?').run(id);
  return NextResponse.json({ ok: true });
}
