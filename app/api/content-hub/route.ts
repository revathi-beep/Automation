import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export function GET(req: NextRequest) {
  const type = new URL(req.url).searchParams.get('type');
  const db = getDb();
  const rows = type
    ? db.prepare('SELECT * FROM content_hub_items WHERE type = ? ORDER BY created_at DESC').all(type)
    : db.prepare('SELECT * FROM content_hub_items ORDER BY created_at DESC').all();
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const { type, name, description, data, tags } = await req.json();
  if (!type || !name?.trim()) {
    return NextResponse.json({ error: 'type and name are required' }, { status: 400 });
  }
  const db = getDb();
  const result = db.prepare(
    'INSERT INTO content_hub_items (type, name, description, data, tags) VALUES (?, ?, ?, ?, ?)'
  ).run(type, name.trim(), description?.trim() ?? '', JSON.stringify(data ?? {}), JSON.stringify(tags ?? []));
  return NextResponse.json(db.prepare('SELECT * FROM content_hub_items WHERE id = ?').get(result.lastInsertRowid), { status: 201 });
}
