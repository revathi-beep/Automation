import { NextResponse } from 'next/server';
import { checkReplies } from '@/lib/gmail';
import { getDb } from '@/lib/db';

export async function POST() {
  const db = getDb();

  try {
    const replies = await checkReplies();
    const updated: number[] = [];

    const sentLeads = db.prepare(`
      SELECT l.id, l.email, l.name FROM leads l
      WHERE l.stage = 'email_sent' AND l.email != ''
    `).all() as { id: number; email: string; name: string }[];

    for (const lead of sentLeads) {
      const match = replies.find(r =>
        r.from.toLowerCase().includes(lead.email.toLowerCase())
      );
      if (match) {
        db.prepare(`UPDATE leads SET stage='replied', replied_at=CURRENT_TIMESTAMP WHERE id=?`).run(lead.id);
        db.prepare(`INSERT INTO conversations (lead_id, channel, subject, message, direction) VALUES (?, 'email', ?, ?, 'inbound')`)
          .run(lead.id, match.subject, match.snippet);
        updated.push(lead.id);
      }
    }

    return NextResponse.json({ checked: replies.length, updated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Check failed';
    console.error('[Reply Check]', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
