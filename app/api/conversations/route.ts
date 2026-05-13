import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const channel = new URL(req.url).searchParams.get('channel');
    const db = getDb();
    let q = `SELECT c.*, l.name as lead_name, l.company_name as lead_company, l.email as lead_email
             FROM conversations c JOIN leads l ON c.lead_id = l.id`;
    const args: string[] = [];
    if (channel && channel !== 'all') { q += ' WHERE c.channel = ?'; args.push(channel); }
    q += ' ORDER BY c.created_at DESC';
    return NextResponse.json(db.prepare(q).all(...args));
  } catch (e) {
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
