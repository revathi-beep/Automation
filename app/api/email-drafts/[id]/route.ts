import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const db = getDb();
    const { id } = await params;
    const body = await req.json();

    const sets: string[] = [];
    const vals: unknown[] = [];

    if ('attachments' in body) {
      sets.push('attachments=?');
      vals.push(typeof body.attachments === 'string' ? body.attachments : JSON.stringify(body.attachments));
    }
    if ('cta_buttons' in body) {
      sets.push('cta_buttons=?');
      vals.push(typeof body.cta_buttons === 'string' ? body.cta_buttons : JSON.stringify(body.cta_buttons));
    }
    if ('subject' in body) { sets.push('subject=?'); vals.push(body.subject); }
    if ('body' in body) { sets.push('body=?'); vals.push(body.body); }

    if (sets.length === 0) return NextResponse.json({ ok: true });
    vals.push(id);
    db.prepare(`UPDATE email_drafts SET ${sets.join(', ')} WHERE id=?`).run(...vals);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
