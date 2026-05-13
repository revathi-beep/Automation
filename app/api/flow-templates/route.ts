import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { FLOW_NODES, FlowData } from '@/lib/wa-flow';

const NODE_ORDER = [
  'welcome','lot_tax','pain_followup','how_works','results','story_followup',
  'capital_report_intro','capital_report_q2','capital_report_q3','capital_report_result',
  'assessment','industry_qual','industry_specific',
  'booking_confirmation','assessment_confirmed','pre_call_complete',
  'day_before_reminder','post_assessment','internal_discussion',
  'pilot_invitation','pilot_confirmed','long_term_nurture','nurture_t1',
  'unsubscribe','removed',
];

// Render messages with {{placeholder}} tokens so they're editable
const TMPL: FlowData = {
  leadName: '{{leadName}}', firstName: '{{firstName}}', companyName: '{{companyName}}',
  industry: '{{industry}}', painPoint: '{{painPoint}}', revenue: '{{revenue}}',
  wipValue: '{{wipValue}}', otdRate: '{{otdRate}}', assessmentDate: '{{assessmentDate}}',
  expertName: '{{expertName}}', machineCount: '{{machineCount}}', nurtureFreq: '{{nurtureFreq}}',
};

export async function GET() {
  const db = getDb();
  const templates = db.prepare('SELECT * FROM flow_templates ORDER BY created_at DESC').all();
  return NextResponse.json({ templates });
}

export async function POST(req: NextRequest) {
  try {
    const { name, description = '', duplicateFromSystem = false } = await req.json();
    if (!name?.trim()) return NextResponse.json({ error: 'Name required' }, { status: 400 });

    const db = getDb();
    const { lastInsertRowid } = db.prepare(
      'INSERT INTO flow_templates (name, description) VALUES (?, ?)'
    ).run(name.trim(), description.trim());
    const flowId = Number(lastInsertRowid);

    if (duplicateFromSystem) {
      const insertNode = db.prepare(`
        INSERT INTO flow_template_nodes
          (flow_id, node_key, name, stage, message, buttons,
           awaits_free_text, free_text_prompt, free_text_field, free_text_next,
           no_reply_hours, no_reply_next, is_terminal, delay_hours, sort_order)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
      `);

      NODE_ORDER.forEach((key, idx) => {
        const n = FLOW_NODES[key];
        if (!n) return;
        let msg = '';
        try { msg = n.getMessage(TMPL); } catch { msg = ''; }

        const buttons = (n.buttons ?? []).map(b => ({
          value: b.value, label: b.label, next: b.next,
          ...(b.storeAs ? { storeAs: b.storeAs } : {}),
        }));

        insertNode.run(
          flowId, key, n.name, n.stage, msg, JSON.stringify(buttons),
          n.awaitsFreeText ? 1 : 0,
          n.freeTextPrompt ?? '', n.freeTextField ?? '', n.freeTextNext ?? '',
          n.noReplyAfterHours ?? null, n.noReplyNext ?? null,
          n.isTerminal ? 1 : 0, n.delayHours ?? null, idx,
        );
      });
    }

    return NextResponse.json({ id: flowId });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
