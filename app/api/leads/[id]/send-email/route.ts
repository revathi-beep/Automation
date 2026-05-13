import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

interface CTAButton { label: string; url: string; }
interface Attachment { name: string; type: string; }

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const leadId = parseInt(id);
    const { subject, body, ctaButtons = [], attachments = [] } = await req.json();

    if (!subject?.trim() || !body?.trim()) {
      return NextResponse.json({ error: 'Subject and body are required' }, { status: 400 });
    }
    const db = getDb();
    const lead = db.prepare('SELECT * FROM leads WHERE id=?').get(leadId) as Record<string, unknown> | undefined;
    if (!lead) return NextResponse.json({ error: 'Lead not found' }, { status: 404 });

    // Compose final body — append CTA buttons then attachment list
    let finalBody: string = body.trim();
    if ((ctaButtons as CTAButton[]).length > 0) {
      const btnLines = (ctaButtons as CTAButton[]).map(b => `[ ${b.label} ]  →  ${b.url}`).join('\n');
      finalBody = `${finalBody}\n\n---\n${btnLines}`;
    }
    if ((attachments as Attachment[]).length > 0) {
      const attLines = (attachments as Attachment[]).map(a => `📎 ${a.name}`).join('\n');
      finalBody = `${finalBody}\n\n${attLines}`;
    }

    db.prepare(
      `INSERT INTO conversations (lead_id, channel, subject, message, direction) VALUES (?, 'email', ?, ?, 'outbound')`
    ).run(leadId, subject.trim(), finalBody);

    const attLog = (attachments as Attachment[]).length > 0
      ? `\n📎 Attachments (${(attachments as Attachment[]).length}): ${(attachments as Attachment[]).map(a => a.name).join(', ')}`
      : '';
    console.log(`\n📧 MANUAL EMAIL SENT (MOCK)\nTo: ${lead.email}\nSubject: ${subject}\n---\n${finalBody}${attLog}\n`);

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
