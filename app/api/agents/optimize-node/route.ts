import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { optimizeFlowNode } from '@/lib/ai';

export async function POST(req: NextRequest) {
  const { message, node_name, stage_label, buttons = [], flow_id, node_key } = await req.json();

  if (!message?.trim()) return NextResponse.json({ error: 'message required' }, { status: 400 });

  const db = getDb();
  const runRes = db.prepare(
    `INSERT INTO agent_runs (lead_id, agent, status, created_at) VALUES (NULL, 'optimize_node', 'running', CURRENT_TIMESTAMP)`
  ).run();
  const runId = runRes.lastInsertRowid;

  try {
    const optimized = await optimizeFlowNode(message, node_name ?? 'Node', stage_label ?? 'Stage', buttons);

    db.prepare(
      `UPDATE agent_runs SET status='completed', result=?, completed_at=CURRENT_TIMESTAMP WHERE id=?`
    ).run(JSON.stringify({ optimized, flow_id, node_key }), runId);

    return NextResponse.json({ optimized });
  } catch (e) {
    const err = (e as Error).message;
    db.prepare(
      `UPDATE agent_runs SET status='failed', error=?, completed_at=CURRENT_TIMESTAMP WHERE id=?`
    ).run(err, runId);
    return NextResponse.json({ error: err }, { status: 500 });
  }
}
