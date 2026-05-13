import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ name: string }> }
) {
  const { name } = await params;
  const company = decodeURIComponent(name);
  const db = getDb();

  const leads = db.prepare(
    `SELECT * FROM leads WHERE company_name = ? ORDER BY created_at DESC`
  ).all(company);

  const conversations = db.prepare(
    `SELECT c.*, l.name as lead_name, l.email as lead_email, l.job_title as lead_job_title
     FROM conversations c
     JOIN leads l ON c.lead_id = l.id
     WHERE l.company_name = ?
     ORDER BY c.created_at DESC`
  ).all(company);

  return NextResponse.json({ leads, conversations });
}
