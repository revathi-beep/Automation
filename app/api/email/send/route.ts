import { NextRequest, NextResponse } from 'next/server';
import { sendEmail } from '@/lib/gmail';
import { getDb } from '@/lib/db';

export async function POST(req: NextRequest) {
  const { draftId } = await req.json();
  const db = getDb();

  const draft = db.prepare(`
    SELECT d.*, l.email, l.name FROM email_drafts d
    JOIN leads l ON l.id = d.lead_id
    WHERE d.id = ?
  `).get(draftId) as { id: number; lead_id: number; subject: string; body: string; email: string; name: string } | undefined;

  if (!draft) return NextResponse.json({ error: 'Draft not found' }, { status: 404 });
  if (!draft.email) return NextResponse.json({ error: 'Lead has no email address' }, { status: 400 });

  try {
    await sendEmail(draft.email, draft.subject, draft.body);

    db.prepare(`UPDATE email_drafts SET status='sent', sent_at=CURRENT_TIMESTAMP WHERE id=?`).run(draft.id);
    db.prepare(`UPDATE leads SET stage='email_sent' WHERE id=?`).run(draft.lead_id);

    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Send failed';
    console.error('[Gmail Send]', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
