import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

interface CTAButton { id: string; label: string; url: string; }
interface Attachment { name: string; url: string; type: string; size: number; }

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const draftId = parseInt(id);
    const { subject, body } = await req.json().catch(() => ({}));
    const db = getDb();

    const draft = db.prepare(
      `SELECT ed.*, l.name as lead_name, l.email as lead_email FROM email_drafts ed JOIN leads l ON ed.lead_id = l.id WHERE ed.id = ?`
    ).get(draftId) as Record<string, unknown> | undefined;

    if (!draft) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const finalSubject = subject || draft.subject;
    const baseBody = (body || draft.body) as string;

    // Parse CTA buttons and attachments saved to the draft
    let ctaButtons: CTAButton[] = [];
    let attachments: Attachment[] = [];
    try { ctaButtons = JSON.parse((draft.cta_buttons as string) || '[]'); } catch { /* empty */ }
    try { attachments = JSON.parse((draft.attachments as string) || '[]'); } catch { /* empty */ }

    // Compose the full email body — append CTA buttons as plain-text links
    let finalBody = baseBody;
    if (ctaButtons.length > 0) {
      const btnLines = ctaButtons.map(b => `[ ${b.label} ]  →  ${b.url}`).join('\n');
      finalBody = `${finalBody}\n\n---\n${btnLines}`;
    }
    if (attachments.length > 0) {
      const attLines = attachments.map(a => `📎 ${a.name}`).join('\n');
      finalBody = `${finalBody}\n\n${attLines}`;
    }

    db.prepare(`UPDATE email_drafts SET status='sent', subject=?, body=?, sent_at=CURRENT_TIMESTAMP WHERE id=?`)
      .run(finalSubject, finalBody, draftId);
    db.prepare(`UPDATE leads SET stage='email_sent' WHERE id=?`).run(draft.lead_id);
    db.prepare(`INSERT INTO conversations (lead_id, channel, subject, message, direction) VALUES (?, 'email', ?, ?, 'outbound')`)
      .run(draft.lead_id, finalSubject, finalBody);

    // Mock send log
    const attLog = attachments.length > 0
      ? `\n📎 Attachments (${attachments.length}): ${attachments.map(a => a.name).join(', ')}`
      : '';
    console.log(`\n📧 EMAIL SENT (MOCK)\nTo: ${draft.lead_email}\nSubject: ${finalSubject}\n---\n${finalBody}${attLog}\n`);

    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
