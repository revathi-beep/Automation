import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();
  const { company_name, contact_name, job_title, email, phone, problem_statement, notes, stage } = await req.json();
  db.prepare(
    `UPDATE crm_deals SET company_name=?, contact_name=?, job_title=?, email=?, phone=?, problem_statement=?, notes=?, stage=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`
  ).run(
    company_name || '', contact_name || '', job_title || '', email || '',
    phone || '', problem_statement || '', notes || '', stage || 'tofu', parseInt(id)
  );
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();
  db.prepare('DELETE FROM crm_deals WHERE id=?').run(parseInt(id));
  return NextResponse.json({ ok: true });
}
