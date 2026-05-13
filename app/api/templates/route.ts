import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export function GET() {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM custom_templates ORDER BY created_at DESC').all();
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const db = getDb();
  const { name, category, description, subject, body, cta_buttons, attachments } = await req.json();
  if (!name?.trim() || !subject?.trim() || !body?.trim()) {
    return NextResponse.json({ error: 'name, subject and body are required' }, { status: 400 });
  }
  const result = db.prepare(
    'INSERT INTO custom_templates (name, category, description, subject, body, cta_buttons, attachments) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(name.trim(), category || 'cold-outreach', description?.trim() || '', subject.trim(), body.trim(), cta_buttons || '[]', attachments || '[]');
  return NextResponse.json({ id: result.lastInsertRowid }, { status: 201 });
}
