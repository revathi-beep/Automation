import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const db = getDb();
    const lead = db.prepare('SELECT * FROM leads WHERE id = ?').get(parseInt(id));
    if (!lead) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const drafts = db.prepare('SELECT * FROM email_drafts WHERE lead_id = ? ORDER BY created_at DESC').all(parseInt(id));
    const conversations = db.prepare('SELECT * FROM conversations WHERE lead_id = ? ORDER BY created_at DESC, id DESC').all(parseInt(id));
    const waFlow = db.prepare('SELECT * FROM whatsapp_flows WHERE lead_id = ? ORDER BY enrolled_at DESC LIMIT 1').get(parseInt(id));

    return NextResponse.json({ lead, drafts, conversations, waFlow });
  } catch (e) {
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { name, company_name, email, phone, job_title, problem_statement } = await req.json();
    if (!name?.trim() || !company_name?.trim() || !email?.trim() || !phone?.trim()) {
      return NextResponse.json({ error: 'Name, company, email and phone are required' }, { status: 400 });
    }
    const db = getDb();
    db.prepare(
      `UPDATE leads SET name=?, company_name=?, email=?, phone=?, job_title=?, problem_statement=? WHERE id=?`
    ).run(name.trim(), company_name.trim(), email.trim(), phone.trim(), job_title?.trim() || null, problem_statement?.trim() || '', parseInt(id));
    const lead = db.prepare('SELECT * FROM leads WHERE id = ?').get(parseInt(id));
    return NextResponse.json({ lead });
  } catch (e) {
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
