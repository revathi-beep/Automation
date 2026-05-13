import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { FLOW_NODES, FlowData } from '@/lib/wa-flow';
import { sendTextMessage, sendButtonMessage, markRead } from '@/lib/whatsapp';

// GET — Meta webhook verification challenge
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get('hub.mode');
  const token = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');

  if (mode === 'subscribe' && token === (process.env.WA_WEBHOOK_SECRET ?? 'patternlab-verify')) {
    return new NextResponse(challenge, { status: 200 });
  }
  return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
}

// POST — incoming messages from Meta
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ status: 'ok' });

  const entry = body?.entry?.[0];
  const changes = entry?.changes?.[0];
  const value = changes?.value;

  if (!value?.messages?.length) {
    return NextResponse.json({ status: 'ok' });
  }

  const msg = value.messages[0];
  const from: string = msg.from; // phone number in E.164 format
  const msgId: string = msg.id;

  // Determine what the user said
  let userReply = '';
  let buttonPayload = '';
  if (msg.type === 'text') {
    userReply = msg.text?.body?.trim() ?? '';
  } else if (msg.type === 'interactive') {
    buttonPayload = msg.interactive?.button_reply?.id ?? '';
    userReply = msg.interactive?.button_reply?.title ?? '';
  }

  if (!userReply && !buttonPayload) {
    return NextResponse.json({ status: 'ok' });
  }

  const db = getDb();

  // Find active WA flow enrollment for this phone
  const enrollment = db.prepare(
    `SELECT wf.*, l.id as lead_id, l.name as lead_name, l.company_name, l.problem_statement, l.industry
     FROM whatsapp_flows wf
     JOIN leads l ON l.id = wf.lead_id
     WHERE wf.phone = ? AND wf.status = 'enrolled' AND wf.unsubscribed = 0
     LIMIT 1`
  ).get(from) as Record<string, unknown> | undefined;

  if (!enrollment) {
    return NextResponse.json({ status: 'ok' });
  }

  await markRead(msgId).catch(() => {});

  const currentNodeKey = (enrollment.current_node as string) ?? 'welcome';
  const currentNode = FLOW_NODES[currentNodeKey];

  if (!currentNode) {
    return NextResponse.json({ status: 'ok' });
  }

  let collectedData: Record<string, string> = {};
  try {
    collectedData = JSON.parse((enrollment.collected_data as string) ?? '{}');
  } catch { /* ignore */ }

  let nextNodeKey: string | null = null;

  // Build FlowData for rendering messages
  const fullName = enrollment.lead_name as string ?? '';
  const flowData: FlowData = {
    leadName: fullName,
    firstName: fullName.split(' ')[0],
    companyName: enrollment.company_name as string ?? '',
    industry: (collectedData.industry ?? enrollment.industry as string) || undefined,
    painPoint: collectedData.painPoint || undefined,
    revenue: collectedData.revenue || undefined,
    wipValue: collectedData.wipValue || undefined,
    otdRate: collectedData.otdRate || undefined,
    assessmentDate: collectedData.assessmentDate || undefined,
    expertName: collectedData.expertName || undefined,
    machineCount: collectedData.machineCount || undefined,
    nurtureFreq: collectedData.nurtureFreq || undefined,
  };

  // Handle data collection node
  if (currentNode.awaitsFreeText && currentNode.freeTextField) {
    collectedData[currentNode.freeTextField] = userReply;
    nextNodeKey = currentNode.freeTextNext ?? null;
  } else {
    // Match button by value or label
    const buttons = currentNode.buttons ?? [];
    let matched = buttons.find(b => b.value === buttonPayload || b.label === userReply || b.value === userReply);

    // Allow numeric shortcut (1, 2, 3)
    if (!matched) {
      const idx = parseInt(userReply, 10) - 1;
      if (!isNaN(idx) && buttons[idx]) matched = buttons[idx];
    }

    if (matched) {
      if (matched.storeAs) {
        collectedData[matched.storeAs.field] = matched.storeAs.value;
      }
      nextNodeKey = matched.next ?? null;
    }
  }

  // Record inbound message
  db.prepare(`INSERT INTO conversations (lead_id, channel, message, direction) VALUES (?, 'whatsapp', ?, 'inbound')`)
    .run(enrollment.lead_id, userReply);

  if (!nextNodeKey) {
    return NextResponse.json({ status: 'ok' });
  }

  const nextNode = FLOW_NODES[nextNodeKey];
  if (!nextNode) {
    return NextResponse.json({ status: 'ok' });
  }

  // Update enrollment state
  db.prepare(`UPDATE whatsapp_flows SET current_node = ?, collected_data = ?, node_entered_at = CURRENT_TIMESTAMP WHERE id = ?`)
    .run(nextNodeKey, JSON.stringify(collectedData), enrollment.id);

  // Send next node message
  try {
    const message = nextNode.getMessage(flowData);
    const buttons = nextNode.buttons ?? [];

    db.prepare(`INSERT INTO conversations (lead_id, channel, message, direction) VALUES (?, 'whatsapp', ?, 'outbound')`)
      .run(enrollment.lead_id, message);

    if (buttons.length > 0) {
      await sendButtonMessage(from, message, buttons.map(b => ({ id: b.value, title: b.label })));
    } else {
      await sendTextMessage(from, message);
    }

    if (nextNode.isTerminal) {
      db.prepare(`UPDATE whatsapp_flows SET status = 'completed' WHERE id = ?`).run(enrollment.id);
    }
  } catch (err) {
    console.error('WA send error:', err);
  }

  return NextResponse.json({ status: 'ok' });
}
