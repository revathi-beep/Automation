import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { generatePersonalisedEmail, fallbackEmail } from '@/lib/ai';

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ leadId: string }> }
) {
  const { leadId } = await params;
  const id = parseInt(leadId);

  const db = getDb();
  const lead = db.prepare('SELECT * FROM leads WHERE id=?').get(id) as Record<string, unknown> | undefined;
  if (!lead) return NextResponse.json({ error: 'Lead not found' }, { status: 404 });

  let persona = { industry: 'Manufacturing', jobTitle: lead.job_title as string || 'Manager', painPoints: [(lead.problem_statement as string) || ''], companySize: 'smb' as const, decisionMakerLevel: 'medium' as const, personaSummary: '' };
  try {
    if (lead.persona_data) {
      const p = JSON.parse(lead.persona_data as string);
      if (p._status === 'completed' || p._status === 'fallback') persona = { ...persona, ...p };
    }
  } catch { /* use default */ }

  const runRes = db.prepare(
    `INSERT INTO agent_runs (lead_id, agent, status, created_at) VALUES (?, 'draft_email', 'running', CURRENT_TIMESTAMP)`
  ).run(id);
  const runId = runRes.lastInsertRowid;

  try {
    const demoUrl = process.env.DEMO_BOOKING_URL || 'https://calendly.com/patternlab/demo';
    const emailContent = await generatePersonalisedEmail(
      lead.name as string,
      lead.company_name as string,
      lead.problem_statement as string,
      persona,
      demoUrl,
    );

    const draftRes = db.prepare(
      `INSERT INTO email_drafts (lead_id, subject, body, status) VALUES (?, ?, ?, 'draft')`
    ).run(id, emailContent.subject, emailContent.body);

    db.prepare(
      `UPDATE agent_runs SET status='completed', result=?, completed_at=CURRENT_TIMESTAMP WHERE id=?`
    ).run(JSON.stringify({ draft_id: draftRes.lastInsertRowid }), runId);

    return NextResponse.json({ draft: { id: draftRes.lastInsertRowid, ...emailContent } });
  } catch (e) {
    const err = (e as Error).message;
    const demoUrl = process.env.DEMO_BOOKING_URL || 'https://calendly.com/patternlab/demo';
    const fallback = fallbackEmail(lead.name as string, lead.company_name as string, lead.problem_statement as string, demoUrl);
    const draftRes = db.prepare(
      `INSERT INTO email_drafts (lead_id, subject, body, status) VALUES (?, ?, ?, 'draft')`
    ).run(id, fallback.subject, fallback.body);

    db.prepare(
      `UPDATE agent_runs SET status='failed', error=?, completed_at=CURRENT_TIMESTAMP WHERE id=?`
    ).run(err, runId);

    return NextResponse.json({ draft: { id: draftRes.lastInsertRowid, ...fallback }, fallback: true }, { status: 200 });
  }
}
