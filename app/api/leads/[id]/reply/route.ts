import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const db = getDb();
    const lead = db.prepare('SELECT * FROM leads WHERE id = ?').get(parseInt(id)) as Record<string, unknown> | undefined;
    if (!lead) return NextResponse.json({ error: 'Lead not found' }, { status: 404 });

    db.prepare(`UPDATE leads SET stage='replied', replied_at=CURRENT_TIMESTAMP WHERE id=?`).run(parseInt(id));
    db.prepare(`INSERT INTO conversations (lead_id, channel, subject, message, direction) VALUES (?, 'email', 'Re: Follow-up', 'Lead replied to the outbound email — ready for SDR assignment', 'inbound')`).run(parseInt(id));

    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
