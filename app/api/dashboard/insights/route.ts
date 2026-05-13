import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export interface Insight {
  type: 'opportunity' | 'warning' | 'trend' | 'success';
  title: string;
  detail: string;
  action: string;
  link?: string;
}

function ruleBasedInsights(leads: Record<string, unknown>[], convs: Record<string, unknown>[]): Insight[] {
  const insights: Insight[] = [];
  const now = Date.now();

  const byStage = (s: string) => leads.filter(l => l.stage === s);
  const emailSent = byStage('email_sent');
  const replied = byStage('replied');
  const pending = [...byStage('pending_review'), ...byStage('draft_rejected')];
  const highPriority = leads.filter(l => l.priority === 'high');
  const total = leads.length;

  // Reply rate
  const replyRate = emailSent.length ? Math.round((replied.length / (emailSent.length + replied.length)) * 100) : 0;

  // Stale high-priority leads (>3 days in email_sent)
  const staleHigh = highPriority.filter(l =>
    l.stage === 'email_sent' &&
    (now - new Date(l.created_at as string).getTime()) > 3 * 86400000
  );
  if (staleHigh.length > 0) {
    insights.push({
      type: 'warning',
      title: `${staleHigh.length} high-priority lead${staleHigh.length > 1 ? 's' : ''} waiting too long`,
      detail: `${staleHigh.map(l => l.name).slice(0, 2).join(', ')} ${staleHigh.length > 2 ? `and ${staleHigh.length - 2} more have` : 'has'} been in "Email Sent" for over 3 days with no reply.`,
      action: 'Follow up via WhatsApp or a personalised second touch',
      link: '/leads',
    });
  }

  // Replied leads waiting for SDR
  if (replied.length > 0) {
    insights.push({
      type: 'opportunity',
      title: `${replied.length} lead${replied.length > 1 ? 's' : ''} replied — don't lose momentum`,
      detail: `${replied.map(l => l.name).slice(0, 2).join(', ')}${replied.length > 2 ? ` and ${replied.length - 2} more` : ''} responded to your email. They're warm and expecting a follow-up call.`,
      action: 'Assign an SDR and book a call within 24 hours',
      link: '/sdr',
    });
  }

  // Pending email drafts
  if (pending.length > 0) {
    insights.push({
      type: 'warning',
      title: `${pending.length} email draft${pending.length > 1 ? 's' : ''} waiting for review`,
      detail: `These AI-written drafts are ready but haven't been sent yet. Each day of delay reduces open rates.`,
      action: 'Review and send drafts now',
      link: '/email-drafts',
    });
  }

  // Company clustering opportunity
  const companyMap: Record<string, number> = {};
  leads.forEach(l => { const c = l.company_name as string; companyMap[c] = (companyMap[c] || 0) + 1; });
  const multiLeadCompanies = Object.entries(companyMap).filter(([, count]) => count > 1);
  if (multiLeadCompanies.length > 0) {
    const [topCompany, topCount] = multiLeadCompanies[0];
    insights.push({
      type: 'trend',
      title: `${multiLeadCompanies.length} compan${multiLeadCompanies.length > 1 ? 'ies have' : 'y has'} multiple contacts`,
      detail: `${topCompany} has ${topCount} leads at different stages. This is an account-based opportunity — coordinate messaging to avoid conflicting outreach.`,
      action: 'View company profile and align your approach',
      link: `/companies/${encodeURIComponent(topCompany)}`,
    });
  }

  // Reply rate insight
  if (total > 5) {
    if (replyRate >= 20) {
      insights.push({
        type: 'success',
        title: `${replyRate}% reply rate — above industry average`,
        detail: `Your personalised outreach is working. The manufacturing industry average is 12–18%. Keep using AI-generated, persona-driven emails.`,
        action: 'Scale outreach — add more leads to the pipeline',
        link: '/leads',
      });
    } else if (replyRate > 0) {
      insights.push({
        type: 'trend',
        title: `${replyRate}% reply rate — room to improve`,
        detail: `Industry average for manufacturing SaaS is 12–18%. Try A/B testing subject lines or following up with a WhatsApp message 48h after email.`,
        action: 'Review email templates and try shorter subject lines',
        link: '/templates',
      });
    }
  }

  // WA channel insight
  const waCounts = convs.filter(c => c.channel === 'whatsapp').length;
  const emailCounts = convs.filter(c => c.channel === 'email').length;
  if (waCounts > emailCounts && waCounts > 5) {
    insights.push({
      type: 'trend',
      title: 'WhatsApp is your top engagement channel',
      detail: `${waCounts} WhatsApp interactions vs ${emailCounts} email exchanges. Manufacturers prefer messaging over email for initial contact.`,
      action: 'Prioritise WhatsApp follow-ups for new leads',
      link: '/conversations',
    });
  }

  return insights.slice(0, 4);
}

export async function GET() {
  const db = getDb();
  const leads = db.prepare('SELECT id, name, company_name, stage, priority, created_at FROM leads WHERE archived_at IS NULL').all() as Record<string, unknown>[];
  const convs = db.prepare('SELECT channel, direction, created_at FROM conversations ORDER BY created_at DESC LIMIT 200').all() as Record<string, unknown>[];

  // Try AI insights first
  const apiKey = process.env.ANTHROPIC_API_KEY ?? '';
  const hasKey = apiKey.length > 20 && !apiKey.includes('REPLACE');

  if (hasKey) {
    try {
      const { default: Anthropic } = await import('@anthropic-ai/sdk');
      const client = new Anthropic({ apiKey });

      const byStage = (s: string) => leads.filter(l => l.stage === s).length;
      const summary = {
        total: leads.length,
        new: byStage('new'),
        pending: byStage('pending_review') + byStage('draft_rejected'),
        emailSent: byStage('email_sent'),
        replied: byStage('replied'),
        sdrAssigned: byStage('sdr_assigned'),
        highPriority: leads.filter(l => l.priority === 'high').length,
        waMessages: convs.filter(c => c.channel === 'whatsapp').length,
        emailMessages: convs.filter(c => c.channel === 'email').length,
      };

      const msg = await client.messages.create({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 600,
        messages: [{
          role: 'user',
          content: `You are an AI analyst for PatternLab, a manufacturing scheduling SaaS. Analyse this sales pipeline data and generate 4 concise, actionable insights for the sales team.

Pipeline snapshot:
${JSON.stringify(summary, null, 2)}

Rules:
- Be specific about the numbers
- Include one recommended next action per insight
- Types: "opportunity" (potential win), "warning" (risk/delay), "trend" (pattern), "success" (celebrating progress)
- Keep each insight detail to 1-2 sentences max
- Relate to manufacturing industry context where relevant

Respond ONLY with valid JSON (no markdown):
{"insights":[{"type":"opportunity|warning|trend|success","title":"short title max 8 words","detail":"1-2 sentences","action":"short recommended action","link":"/leads|/sdr|/email-drafts|/pipeline|/conversations|/templates"}]}`,
        }],
      });

      const text = msg.content[0].type === 'text' ? msg.content[0].text : '{}';
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed.insights) && parsed.insights.length > 0) {
        return NextResponse.json({ insights: parsed.insights, aiGenerated: true });
      }
    } catch {
      // fall through to rule-based
    }
  }

  const insights = ruleBasedInsights(leads, convs);
  return NextResponse.json({ insights, aiGenerated: false });
}
