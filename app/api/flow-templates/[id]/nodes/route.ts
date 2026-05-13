import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const flowId = parseInt(id);
  const body = await req.json();
  const {
    node_key, name, stage = 1, message = '',
    buttons = [], awaits_free_text = false,
    free_text_prompt = '', free_text_field = '', free_text_next = '',
    no_reply_hours = null, no_reply_next = null,
    is_terminal = false, delay_hours = null, sort_order = 0,
  } = body;

  if (!node_key?.trim() || !name?.trim()) {
    return NextResponse.json({ error: 'node_key and name required' }, { status: 400 });
  }

  const db = getDb();
  try {
    const { lastInsertRowid } = db.prepare(`
      INSERT INTO flow_template_nodes
        (flow_id, node_key, name, stage, message, buttons,
         awaits_free_text, free_text_prompt, free_text_field, free_text_next,
         no_reply_hours, no_reply_next, is_terminal, delay_hours, sort_order)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `).run(
      flowId, node_key.trim(), name.trim(), stage, message,
      JSON.stringify(buttons),
      awaits_free_text ? 1 : 0,
      free_text_prompt, free_text_field, free_text_next,
      no_reply_hours, no_reply_next,
      is_terminal ? 1 : 0, delay_hours, sort_order,
    );

    const row = db.prepare('SELECT * FROM flow_template_nodes WHERE id=?').get(Number(lastInsertRowid)) as Record<string, unknown>;
    return NextResponse.json({
      node: {
        ...row,
        buttons: (() => { try { return JSON.parse(row.buttons as string); } catch { return []; } })(),
        awaits_free_text: !!(row.awaits_free_text as number),
        is_terminal: !!(row.is_terminal as number),
      }
    });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    if (msg.includes('UNIQUE')) return NextResponse.json({ error: 'node_key already exists in this flow' }, { status: 409 });
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
