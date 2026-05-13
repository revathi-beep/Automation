import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET(req: NextRequest) {
  try {
    const status = new URL(req.url).searchParams.get('status');
    const db = getDb();
    let q = `SELECT ed.*, l.name as lead_name, l.email as lead_email, l.company_name as lead_company, l.problem_statement as lead_problem
             FROM email_drafts ed JOIN leads l ON ed.lead_id = l.id`;
    const args: string[] = [];
    if (status) { q += ' WHERE ed.status = ?'; args.push(status); }
    q += ' ORDER BY ed.created_at DESC';
    return NextResponse.json(db.prepare(q).all(...args));
  } catch (e) {
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
