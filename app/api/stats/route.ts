import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

function count(db: ReturnType<typeof import('@/lib/db').getDb>, sql: string): number {
  return (db.prepare(sql).get() as { count: number }).count;
}

export async function GET() {
  try {
    const db = getDb();
    return NextResponse.json({
      totalLeads: count(db, 'SELECT COUNT(*) as count FROM leads WHERE stage != \'archived\''),
      newLeads: count(db, "SELECT COUNT(*) as count FROM leads WHERE stage='new'"),
      pendingReview: count(db, "SELECT COUNT(*) as count FROM leads WHERE stage='pending_review'"),
      draftRejected: count(db, "SELECT COUNT(*) as count FROM leads WHERE stage='draft_rejected'"),
      emailSent: count(db, "SELECT COUNT(*) as count FROM leads WHERE stage='email_sent'"),
      replied: count(db, "SELECT COUNT(*) as count FROM leads WHERE stage='replied'"),
      sdrAssigned: count(db, "SELECT COUNT(*) as count FROM leads WHERE stage='sdr_assigned'"),
      archived: count(db, "SELECT COUNT(*) as count FROM leads WHERE stage='archived'"),
      waEnrolled: count(db, 'SELECT COUNT(*) as count FROM leads WHERE wa_enrolled=1'),
      totalConversations: count(db, 'SELECT COUNT(*) as count FROM conversations'),
    });
  } catch (e) {
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
