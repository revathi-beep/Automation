import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export function GET() {
  const db = getDb();
  const rows = db.prepare(`
    SELECT s.*,
      (SELECT COUNT(*) FROM sequence_steps ss WHERE ss.sequence_id = s.id) as step_count,
      (SELECT COUNT(*) FROM sequence_enrollments se WHERE se.sequence_id = s.id AND se.status != 'removed') as enrollment_count
    FROM sequences s
    ORDER BY s.created_at DESC
  `).all();
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const db = getDb();
  const { name, description } = await req.json();
  if (!name?.trim()) return NextResponse.json({ error: 'Name required' }, { status: 400 });
  const result = db.prepare('INSERT INTO sequences (name, description) VALUES (?, ?)').run(name.trim(), description?.trim() || '');
  const row = db.prepare('SELECT * FROM sequences WHERE id=?').get(result.lastInsertRowid);
  return NextResponse.json(row, { status: 201 });
}
