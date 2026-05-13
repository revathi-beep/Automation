import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET(req: NextRequest) {
  const db = getDb();
  const raw = req.nextUrl.searchParams.get('lead_ids') ?? '';
  const leadIds = raw.split(',').map(Number).filter(Boolean);
  if (leadIds.length === 0) return NextResponse.json([]);
  const placeholders = leadIds.map(() => '?').join(',');
  const rows = db.prepare(
    `SELECT jt.*, l.name as lead_name, l.company_name, l.job_title
     FROM journey_touchpoints jt
     JOIN leads l ON jt.lead_id = l.id
     WHERE jt.lead_id IN (${placeholders})
     ORDER BY jt.occurred_at DESC`
  ).all(...leadIds);
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const db = getDb();
  const { lead_id, type, source, page, description, duration_minutes, occurred_at } = await req.json();
  if (!lead_id || !type) return NextResponse.json({ error: 'lead_id and type required' }, { status: 400 });
  const result = db.prepare(
    `INSERT INTO journey_touchpoints (lead_id, type, source, page, description, duration_minutes, occurred_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(lead_id, type, source || '', page || '', description || '', duration_minutes ?? null, occurred_at || new Date().toISOString());
  const row = db.prepare('SELECT * FROM journey_touchpoints WHERE id=?').get(result.lastInsertRowid);
  return NextResponse.json(row, { status: 201 });
}
