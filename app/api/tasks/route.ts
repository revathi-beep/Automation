import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET(req: NextRequest) {
  const db = getDb();
  const date = req.nextUrl.searchParams.get('date');
  const tasks = date
    ? db.prepare('SELECT * FROM tasks WHERE due_date=? ORDER BY due_time ASC, created_at ASC').all(date)
    : db.prepare('SELECT * FROM tasks ORDER BY due_date ASC, due_time ASC, created_at ASC').all();
  return NextResponse.json(tasks);
}

export async function POST(req: NextRequest) {
  const db = getDb();
  const { title, description, due_date, due_time, color } = await req.json();
  if (!title?.trim()) return NextResponse.json({ error: 'title required' }, { status: 400 });
  const result = db.prepare(
    `INSERT INTO tasks (title, description, due_date, due_time, color) VALUES (?, ?, ?, ?, ?)`
  ).run(title.trim(), description || '', due_date || null, due_time || null, color || 'violet');
  const task = db.prepare('SELECT * FROM tasks WHERE id=?').get(result.lastInsertRowid);
  return NextResponse.json(task, { status: 201 });
}
