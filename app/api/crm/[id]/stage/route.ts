import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();
  const { stage } = await req.json();
  db.prepare('UPDATE crm_deals SET stage=?, updated_at=CURRENT_TIMESTAMP WHERE id=?').run(stage, parseInt(id));
  return NextResponse.json({ ok: true });
}
