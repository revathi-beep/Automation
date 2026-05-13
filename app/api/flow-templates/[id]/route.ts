import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

function parseNode(row: Record<string, unknown>) {
  return {
    node_key: row.node_key,
    name: row.name,
    stage: row.stage,
    message: row.message,
    buttons: (() => { try { return JSON.parse(row.buttons as string); } catch { return []; } })(),
    awaits_free_text: !!(row.awaits_free_text as number),
    free_text_prompt: row.free_text_prompt ?? '',
    free_text_field: row.free_text_field ?? '',
    free_text_next: row.free_text_next ?? '',
    free_text_fallback: (row.free_text_fallback as string | null) ?? null,
    no_reply_hours: row.no_reply_hours ?? null,
    no_reply_next: row.no_reply_next ?? null,
    is_terminal: !!(row.is_terminal as number),
    delay_hours: row.delay_hours ?? null,
    sort_order: row.sort_order ?? 0,
  };
}

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();
  const template = db.prepare('SELECT * FROM flow_templates WHERE id=?').get(parseInt(id));
  if (!template) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const rows = db.prepare('SELECT * FROM flow_template_nodes WHERE flow_id=? ORDER BY sort_order ASC, id ASC').all(parseInt(id)) as Record<string, unknown>[];
  return NextResponse.json({ template, nodes: rows.map(parseNode) });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { name, description } = await req.json();
  const db = getDb();
  db.prepare('UPDATE flow_templates SET name=?, description=? WHERE id=?').run(
    name?.trim() ?? '', description?.trim() ?? '', parseInt(id)
  );
  const template = db.prepare('SELECT * FROM flow_templates WHERE id=?').get(parseInt(id));
  return NextResponse.json({ template });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();
  db.prepare('DELETE FROM flow_templates WHERE id=?').run(parseInt(id));
  return NextResponse.json({ ok: true });
}
