import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ leadId: string }> }
) {
  try {
    const { leadId } = await params;
    const id = parseInt(leadId);
    const { response } = await req.json();
    if (!['book_demo', 'learn_more'].includes(response)) {
      return NextResponse.json({ error: 'Invalid response' }, { status: 400 });
    }
    const db = getDb();
    db.prepare(`UPDATE whatsapp_flows SET status='responded', response=?, responded_at=CURRENT_TIMESTAMP WHERE lead_id=?`).run(response, id);
    db.prepare(`UPDATE leads SET wa_response=? WHERE id=?`).run(response, id);

    const msg = response === 'book_demo'
      ? 'Lead tapped "Book a Demo" — sending calendar/demo booking link'
      : 'Lead tapped "Learn More" — sending solution information';
    db.prepare(`INSERT INTO conversations (lead_id, channel, message, direction) VALUES (?, 'whatsapp', ?, 'inbound')`).run(id, msg);

    const followUp = response === 'book_demo'
      ? 'Sent demo booking link via WhatsApp'
      : 'Sent solution information package via WhatsApp';
    db.prepare(`INSERT INTO conversations (lead_id, channel, message, direction) VALUES (?, 'whatsapp', ?, 'outbound')`).run(id, followUp);

    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
