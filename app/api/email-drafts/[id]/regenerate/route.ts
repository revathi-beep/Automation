import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { regenerateEmail, fallbackEmail } from '@/lib/ai';
import { PersonaData } from '@/lib/types';

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const draftId = parseInt(id);
    const db = getDb();
    const draft = db.prepare(
      `SELECT ed.*, l.name as lead_name, l.company_name as lead_company, l.problem_statement as lead_problem, l.persona_data, l.job_title, l.industry
       FROM email_drafts ed JOIN leads l ON ed.lead_id = l.id WHERE ed.id = ?`
    ).get(draftId) as Record<string, unknown> | undefined;

    if (!draft) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const persona: PersonaData = draft.persona_data ? JSON.parse(draft.persona_data as string) : { industry: draft.industry || 'Technology', jobTitle: draft.job_title || 'Manager', painPoints: [], companySize: 'smb', decisionMakerLevel: 'medium', personaSummary: '' };
    const demoUrl = process.env.DEMO_BOOKING_URL || 'https://calendly.com/patternlab/demo';

    let result: { subject: string; body: string };
    try {
      result = await regenerateEmail(draft.lead_name as string, draft.lead_company as string, draft.lead_problem as string, persona, draft.revision_notes as string || '', demoUrl);
    } catch {
      result = fallbackEmail(draft.lead_name as string, draft.lead_company as string, draft.lead_problem as string, demoUrl);
    }

    db.prepare(`UPDATE email_drafts SET subject=?, body=?, status='draft', revision_notes=NULL WHERE id=?`).run(result.subject, result.body, draftId);
    db.prepare(`UPDATE leads SET stage='pending_review' WHERE id=?`).run(draft.lead_id);

    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
