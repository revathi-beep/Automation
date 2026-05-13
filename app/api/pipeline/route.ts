import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET() {
  try {
    const db = getDb();
    const leads = db.prepare(
      `SELECT id, name, company_name, stage, created_at, wa_enrolled, wa_response, industry, job_title, problem_statement
       FROM leads ORDER BY created_at DESC`
    ).all();
    return NextResponse.json(leads);
  } catch (e) {
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
