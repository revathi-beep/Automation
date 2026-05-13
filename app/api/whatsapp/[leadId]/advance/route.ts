import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getNode, advanceByButton, advanceByText, buildFlowData, STAGE_LABELS } from '@/lib/wa-flow';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ leadId: string }> }
) {
  try {
    const { leadId } = await params;
    const id = parseInt(leadId);
    const { type, value } = await req.json() as { type: 'button' | 'text'; value: string };

    if (!type || !value?.trim()) {
      return NextResponse.json({ error: 'type and value are required' }, { status: 400 });
    }

    const db = getDb();
    const lead = db.prepare('SELECT * FROM leads WHERE id=?').get(id) as Record<string, unknown> | undefined;
    if (!lead) return NextResponse.json({ error: 'Lead not found' }, { status: 404 });

    const flow = db.prepare('SELECT * FROM whatsapp_flows WHERE lead_id=? ORDER BY enrolled_at DESC LIMIT 1').get(id) as Record<string, unknown> | undefined;
    if (!flow) return NextResponse.json({ error: 'Not enrolled in WhatsApp flow' }, { status: 404 });

    const currentNodeId = (flow.current_node as string) || 'welcome';
    const collected: Record<string, string> = (() => {
      try { return JSON.parse(flow.collected_data as string || '{}'); } catch { return {}; }
    })();

    let nextNodeId: string;
    let updatedData: Record<string, string>;

    if (type === 'button') {
      ({ nextNodeId, updatedData } = advanceByButton(currentNodeId, value, collected));
    } else {
      ({ nextNodeId, updatedData } = advanceByText(currentNodeId, value, collected));
    }

    const nextNode = getNode(nextNodeId);
    const flowData = buildFlowData(
      { name: lead.name as string, company_name: lead.company_name as string, industry: lead.industry as string | null },
      updatedData
    );
    const message = nextNode ? nextNode.getMessage(flowData) : '';

    // Log the inbound reply
    const currentNode = getNode(currentNodeId);
    const replyLabel = type === 'button'
      ? (currentNode?.buttons?.find(b => b.value === value)?.label ?? value)
      : value;
    db.prepare(`INSERT INTO conversations (lead_id, channel, message, direction) VALUES (?, 'whatsapp', ?, 'inbound')`).run(id, replyLabel);

    // Log the outbound next message
    if (message) {
      db.prepare(`INSERT INTO conversations (lead_id, channel, message, direction) VALUES (?, 'whatsapp', ?, 'outbound')`).run(id, message);
    }

    // Update flow state
    const isUnsubscribed = nextNodeId === 'removed' ? 1 : 0;
    db.prepare(
      `UPDATE whatsapp_flows SET current_node=?, collected_data=?, unsubscribed=?, node_entered_at=CURRENT_TIMESTAMP WHERE lead_id=?`
    ).run(nextNodeId, JSON.stringify(updatedData), isUnsubscribed, id);

    // Sync industry back to lead if captured
    if (updatedData.industry && !lead.industry) {
      db.prepare(`UPDATE leads SET industry=? WHERE id=?`).run(updatedData.industry, id);
    }

    return NextResponse.json({
      current_node: nextNodeId,
      node_name: nextNode?.name ?? nextNodeId,
      node_stage: nextNode?.stage ?? 1,
      stage_label: STAGE_LABELS[nextNode?.stage ?? 1] ?? 'Unknown',
      current_message: message,
      buttons: nextNode?.buttons ?? null,
      awaits_free_text: nextNode?.awaitsFreeText ?? false,
      free_text_prompt: nextNode?.freeTextPrompt ?? null,
      is_terminal: nextNode?.isTerminal ?? false,
      collected_data: updatedData,
    });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
