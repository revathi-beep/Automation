import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { assigned_sdr, sdr_notes } = await req.json();
    if (!assigned_sdr) return NextResponse.json({ error: 'SDR name required' }, { status: 400 });
    const db = getDb();
    db.prepare(`UPDATE leads SET stage='sdr_assigned', assigned_sdr=?, sdr_notes=? WHERE id=?`).run(assigned_sdr, sdr_notes || '', parseInt(id));
    db.prepare(`INSERT INTO conversations (lead_id, channel, message, direction) VALUES (?, 'email', ?, 'outbound')`).run(parseInt(id), `Assigned to SDR: ${assigned_sdr}. Notes: ${sdr_notes || 'None'}`);
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
