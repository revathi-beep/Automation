import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { suggestReply, ConversationMessage } from '@/lib/ai';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ leadId: string }> }
) {
  const { leadId } = await params;
  const id = parseInt(leadId);
  const { channel = 'email' } = await req.json();

  const db = getDb();
  const lead = db.prepare('SELECT * FROM leads WHERE id=?').get(id) as Record<string, unknown> | undefined;
  if (!lead) return NextResponse.json({ error: 'Lead not found' }, { status: 404 });

  const rawMsgs = db.prepare(
    'SELECT direction, channel, message, created_at FROM conversations WHERE lead_id=? ORDER BY created_at ASC, id ASC'
  ).all(id) as ConversationMessage[];

  const filtered = rawMsgs.filter(m => channel === 'all' || m.channel === channel);

  const runRes = db.prepare(
    `INSERT INTO agent_runs (lead_id, agent, status, created_at) VALUES (?, 'suggest_reply', 'running', CURRENT_TIMESTAMP)`
  ).run(id);
  const runId = runRes.lastInsertRowid;

  try {
    const replies = await suggestReply(
      lead.name as string,
      lead.company_name as string,
      channel as 'email' | 'whatsapp',
      filtered,
    );

    db.prepare(
      `UPDATE agent_runs SET status='completed', result=?, completed_at=CURRENT_TIMESTAMP WHERE id=?`
    ).run(JSON.stringify({ replies }), runId);

    return NextResponse.json({ replies });
  } catch (e) {
    const err = (e as Error).message;
    db.prepare(
      `UPDATE agent_runs SET status='failed', error=?, completed_at=CURRENT_TIMESTAMP WHERE id=?`
    ).run(err, runId);
    return NextResponse.json({ error: err }, { status: 500 });
  }
}
