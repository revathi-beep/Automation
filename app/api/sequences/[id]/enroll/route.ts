import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();
  const { lead_ids } = await req.json() as { lead_ids: number[] };
  if (!Array.isArray(lead_ids) || lead_ids.length === 0) {
    return NextResponse.json({ error: 'lead_ids required' }, { status: 400 });
  }
  const seqId = parseInt(id);
  let enrolled = 0;
  for (const leadId of lead_ids) {
    const existing = db.prepare(
      "SELECT id FROM sequence_enrollments WHERE sequence_id=? AND lead_id=? AND status != 'removed'"
    ).get(seqId, leadId);
    if (!existing) {
      db.prepare('INSERT INTO sequence_enrollments (sequence_id, lead_id) VALUES (?, ?)').run(seqId, leadId);
      enrolled++;
    }
  }
  return NextResponse.json({ enrolled });
}
