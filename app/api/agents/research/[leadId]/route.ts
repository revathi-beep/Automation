import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { researchPersona, fallbackPersona } from '@/lib/ai';

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ leadId: string }> }
) {
  const { leadId } = await params;
  const id = parseInt(leadId);

  const db = getDb();
  const lead = db.prepare('SELECT * FROM leads WHERE id=?').get(id) as Record<string, unknown> | undefined;
  if (!lead) return NextResponse.json({ error: 'Lead not found' }, { status: 404 });

  const runRes = db.prepare(
    `INSERT INTO agent_runs (lead_id, agent, status, created_at) VALUES (?, 'research', 'running', CURRENT_TIMESTAMP)`
  ).run(id);
  const runId = runRes.lastInsertRowid;

  db.prepare(`UPDATE leads SET persona_data=? WHERE id=?`).run(
    JSON.stringify({ _status: 'running' }), id
  );

  try {
    const persona = await researchPersona(
      lead.company_name as string,
      lead.problem_statement as string,
    );

    const stored = { ...persona, _status: 'completed', _researched_at: new Date().toISOString() };
    db.prepare(`UPDATE leads SET persona_data=?, industry=?, stage='pending_review' WHERE id=?`).run(
      JSON.stringify(stored), persona.industry, id
    );

    db.prepare(
      `UPDATE agent_runs SET status='completed', result=?, completed_at=CURRENT_TIMESTAMP WHERE id=?`
    ).run(JSON.stringify(persona), runId);

    return NextResponse.json({ persona: stored });
  } catch (e) {
    const err = (e as Error).message;
    const fallback = fallbackPersona(lead.company_name as string, lead.problem_statement as string);
    const stored = { ...fallback, _status: 'fallback', _error: err };
    db.prepare(`UPDATE leads SET persona_data=? WHERE id=?`).run(JSON.stringify(stored), id);
    db.prepare(
      `UPDATE agent_runs SET status='failed', error=?, completed_at=CURRENT_TIMESTAMP WHERE id=?`
    ).run(err, runId);
    return NextResponse.json({ error: err, persona: stored }, { status: 500 });
  }
}
