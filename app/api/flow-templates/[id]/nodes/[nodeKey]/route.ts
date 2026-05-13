import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string; nodeKey: string }> }
) {
  const { id, nodeKey } = await params;
  const flowId = parseInt(id);
  const {
    name, stage, message, buttons = [],
    awaits_free_text = false,
    free_text_prompt = '', free_text_field = '', free_text_next = '',
    free_text_fallback = null,
    no_reply_hours = null, no_reply_next = null,
    is_terminal = false, delay_hours = null,
  } = await req.json();

  const db = getDb();
  db.prepare(`
    UPDATE flow_template_nodes SET
      name=?, stage=?, message=?, buttons=?,
      awaits_free_text=?, free_text_prompt=?, free_text_field=?, free_text_next=?,
      free_text_fallback=?,
      no_reply_hours=?, no_reply_next=?, is_terminal=?, delay_hours=?
    WHERE flow_id=? AND node_key=?
  `).run(
    name, stage, message, JSON.stringify(buttons),
    awaits_free_text ? 1 : 0,
    free_text_prompt, free_text_field, free_text_next,
    free_text_fallback || null,
    no_reply_hours, no_reply_next,
    is_terminal ? 1 : 0, delay_hours,
    flowId, nodeKey,
  );

  const row = db.prepare('SELECT * FROM flow_template_nodes WHERE flow_id=? AND node_key=?').get(flowId, nodeKey) as Record<string, unknown>;
  return NextResponse.json({
    node: {
      ...row,
      buttons: (() => { try { return JSON.parse(row.buttons as string); } catch { return []; } })(),
      awaits_free_text: !!(row.awaits_free_text as number),
      is_terminal: !!(row.is_terminal as number),
      free_text_fallback: (row.free_text_fallback as string | null) ?? null,
    }
  });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; nodeKey: string }> }
) {
  const { id, nodeKey } = await params;
  const db = getDb();
  db.prepare('DELETE FROM flow_template_nodes WHERE flow_id=? AND node_key=?').run(parseInt(id), nodeKey);
  return NextResponse.json({ ok: true });
}
