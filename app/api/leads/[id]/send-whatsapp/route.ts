import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const leadId = parseInt(id);
    const { message } = await req.json();
    if (!message?.trim()) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 });
    }
    const db = getDb();
    const lead = db.prepare('SELECT * FROM leads WHERE id=?').get(leadId) as Record<string, unknown> | undefined;
    if (!lead) return NextResponse.json({ error: 'Lead not found' }, { status: 404 });

    db.prepare(
      `INSERT INTO conversations (lead_id, channel, message, direction) VALUES (?, 'whatsapp', ?, 'outbound')`
    ).run(leadId, message.trim());

    console.log(`\n💬 MANUAL WHATSAPP SENT (MOCK)\nTo: ${lead.phone}\n---\n${message}\n`);
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
