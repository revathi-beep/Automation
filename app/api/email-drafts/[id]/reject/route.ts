import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { revision_notes } = await req.json().catch(() => ({}));
    const db = getDb();
    db.prepare(`UPDATE email_drafts SET status='rejected', revision_notes=?, revision_count=revision_count+1 WHERE id=?`).run(revision_notes || '', parseInt(id));
    db.prepare(`UPDATE leads SET stage='draft_rejected' WHERE id=(SELECT lead_id FROM email_drafts WHERE id=?)`).run(parseInt(id));
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
