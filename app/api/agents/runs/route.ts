import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET() {
  const db = getDb();
  const runs = db.prepare(`
    SELECT r.*, l.name as lead_name, l.company_name
    FROM agent_runs r
    LEFT JOIN leads l ON l.id = r.lead_id
    ORDER BY r.created_at DESC
    LIMIT 100
  `).all();
  return NextResponse.json({ runs });
}
