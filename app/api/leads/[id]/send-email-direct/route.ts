import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { sendEmail } from '@/lib/gmail';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const leadId = parseInt(id);
    const { subject, body } = await req.json();

    if (!subject?.trim() || !body?.trim()) {
      return NextResponse.json({ error: 'Subject and body are required' }, { status: 400 });
    }

    const db = getDb();
    const lead = db.prepare('SELECT * FROM leads WHERE id=?').get(leadId) as Record<string, unknown> | undefined;
    if (!lead) return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
    if (!lead.email) return NextResponse.json({ error: 'Lead has no email address' }, { status: 400 });

    let sent = false;
    try {
      await sendEmail(lead.email as string, subject.trim(), body.trim());
      sent = true;
    } catch (err) {
      console.warn('[Gmail] Not connected or send failed — logging as mock:', (err as Error).message);
      console.log(`\n✉ MANUAL EMAIL SENT (MOCK)\nTo: ${lead.email}\nSubject: ${subject}\n---\n${body}\n`);
    }

    db.prepare(
      `INSERT INTO conversations (lead_id, channel, subject, message, direction) VALUES (?, 'email', ?, ?, 'outbound')`
    ).run(leadId, subject.trim(), body.trim());

    return NextResponse.json({ success: true, sent });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
