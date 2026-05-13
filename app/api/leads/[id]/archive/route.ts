import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { reason = 'manual' } = await req.json().catch(() => ({}));
    const db = getDb();
    db.prepare(`UPDATE leads SET stage='archived', archived_at=CURRENT_TIMESTAMP, archived_reason=? WHERE id=?`).run(reason, parseInt(id));
    return NextResponse.json({ success: true });
  } catch (e) {
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
