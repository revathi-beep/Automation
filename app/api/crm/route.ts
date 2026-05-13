import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET() {
  const db = getDb();
  const deals = db.prepare('SELECT * FROM crm_deals ORDER BY created_at DESC').all();
  return NextResponse.json(deals);
}

export async function POST(req: NextRequest) {
  const db = getDb();
  const { company_name, contact_name, job_title, email, phone, problem_statement, stage } = await req.json();
  if (!company_name?.trim() || !contact_name?.trim()) {
    return NextResponse.json({ error: 'company_name and contact_name are required' }, { status: 400 });
  }
  const result = db.prepare(
    `INSERT INTO crm_deals (company_name, contact_name, job_title, email, phone, problem_statement, stage)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(company_name.trim(), contact_name.trim(), job_title || '', email || '', phone || '', problem_statement || '', stage || 'tofu');
  const deal = db.prepare('SELECT * FROM crm_deals WHERE id=?').get(result.lastInsertRowid);
  return NextResponse.json(deal, { status: 201 });
}
