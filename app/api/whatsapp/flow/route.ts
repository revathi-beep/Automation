import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { getNode, buildFlowData, STAGE_LABELS } from '@/lib/wa-flow';

export function GET() {
  const db = getDb();
  const rows = db.prepare(`
    SELECT wf.*, l.name as lead_name, l.company_name, l.industry, l.phone as lead_phone
    FROM whatsapp_flows wf
    JOIN leads l ON l.id = wf.lead_id
    ORDER BY wf.enrolled_at DESC
  `).all() as Array<Record<string, unknown>>;

  const result = rows.map((row) => {
    const nodeId = (row.current_node as string) || 'welcome';
    const node = getNode(nodeId);
    const collected: Record<string, string> = (() => {
      try { return JSON.parse(row.collected_data as string || '{}'); } catch { return {}; }
    })();
    const flowData = buildFlowData(
      { name: row.lead_name as string, company_name: row.company_name as string, industry: row.industry as string | null },
      collected
    );
    const message = node ? node.getMessage(flowData) : '';
    return {
      id: row.id,
      lead_id: row.lead_id,
      lead_name: row.lead_name,
      lead_company: row.company_name,
      phone: row.phone,
      current_node: nodeId,
      node_name: node?.name ?? nodeId,
      node_stage: node?.stage ?? 1,
      stage_label: STAGE_LABELS[node?.stage ?? 1] ?? 'Unknown',
      current_message: message,
      buttons: node?.buttons ?? null,
      awaits_free_text: node?.awaitsFreeText ?? false,
      free_text_prompt: node?.freeTextPrompt ?? null,
      is_terminal: node?.isTerminal ?? false,
      unsubscribed: row.unsubscribed,
      collected_data: collected,
      enrolled_at: row.enrolled_at,
      node_entered_at: row.node_entered_at,
    };
  });

  return NextResponse.json(result);
}
