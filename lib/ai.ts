import Anthropic from '@anthropic-ai/sdk';
import { PersonaData } from './types';

function getClient(): Anthropic {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey || apiKey === 'your_anthropic_api_key_here') {
    throw new Error('ANTHROPIC_API_KEY not configured');
  }
  return new Anthropic({ apiKey });
}

export async function researchPersona(
  company: string,
  problemStatement: string
): Promise<PersonaData> {
  const client = getClient();
  const msg = await client.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 512,
    messages: [{
      role: 'user',
      content: `Research this lead's persona based on:
- Company: ${company}
- Problem Statement: ${problemStatement}

Infer and respond ONLY with valid JSON (no markdown):
{"industry":"...","jobTitle":"...","painPoints":["...","..."],"companySize":"startup|smb|enterprise","decisionMakerLevel":"high|medium|low","personaSummary":"2 sentence summary"}`,
    }],
  });
  const text = msg.content[0].type === 'text' ? msg.content[0].text : '{}';
  return JSON.parse(text);
}

export async function generatePersonalisedEmail(
  name: string,
  company: string,
  problemStatement: string,
  persona: PersonaData,
  demoUrl: string
): Promise<{ subject: string; body: string }> {
  const client = getClient();
  const msg = await client.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 1024,
    messages: [{
      role: 'user',
      content: `Write a highly personalised outbound email for this lead.

Lead:
- Name: ${name}
- Company: ${company}
- Problem: ${problemStatement}

Persona Research:
- Industry: ${persona.industry}
- Job Title: ${persona.jobTitle}
- Pain Points: ${persona.painPoints.join(', ')}
- Company Size: ${persona.companySize}
- Summary: ${persona.personaSummary}

Requirements:
- Reference their specific problem statement
- Use industry language relevant to ${persona.industry}
- Address their pain points naturally
- 2-3 paragraphs, consultative tone
- Clear CTA with demo booking link: ${demoUrl}
- Sign off as "The PatternLab Team"

Respond ONLY with valid JSON (no markdown):
{"subject":"...","body":"... with \\n for line breaks"}`,
    }],
  });
  const text = msg.content[0].type === 'text' ? msg.content[0].text : '{}';
  const parsed = JSON.parse(text);
  return { subject: parsed.subject, body: parsed.body };
}

export async function regenerateEmail(
  name: string,
  company: string,
  problemStatement: string,
  persona: PersonaData,
  revisionNotes: string,
  demoUrl: string
): Promise<{ subject: string; body: string }> {
  const client = getClient();
  const msg = await client.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 1024,
    messages: [{
      role: 'user',
      content: `Revise this email draft based on the reviewer's notes.

Lead: ${name} at ${company}
Problem: ${problemStatement}
Persona: ${persona.jobTitle} in ${persona.industry}, pain points: ${persona.painPoints.join(', ')}
Demo URL: ${demoUrl}

Reviewer's revision notes: ${revisionNotes}

Apply the revision notes carefully and rewrite the email.
Respond ONLY with valid JSON (no markdown):
{"subject":"...","body":"... with \\n for line breaks"}`,
    }],
  });
  const text = msg.content[0].type === 'text' ? msg.content[0].text : '{}';
  const parsed = JSON.parse(text);
  return { subject: parsed.subject, body: parsed.body };
}

export interface ConversationMessage {
  direction: 'inbound' | 'outbound';
  channel: string;
  message: string;
  created_at: string;
}

export async function suggestReply(
  leadName: string,
  companyName: string,
  channel: 'email' | 'whatsapp',
  thread: ConversationMessage[]
): Promise<string[]> {
  const client = getClient();
  const threadText = thread.slice(-12).map(m =>
    `[${m.direction === 'outbound' ? 'PatternLab' : leadName}]: ${m.message}`
  ).join('\n\n');

  const msg = await client.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 800,
    system: `You are a B2B sales assistant for PatternLab, a manufacturing scheduling SaaS. You help write concise, professional ${channel === 'whatsapp' ? 'WhatsApp' : 'email'} replies that move deals forward. Tone: warm, confident, consultative. Never pushy.`,
    messages: [{
      role: 'user',
      content: `Lead: ${leadName} at ${companyName}
Channel: ${channel}

Conversation so far:
${threadText}

Write 3 different reply options. Each should be distinct in approach (e.g. one direct, one empathetic, one value-focused). Keep them natural for ${channel === 'whatsapp' ? 'WhatsApp (short, conversational)' : 'email (slightly more formal)'}.

Respond ONLY with valid JSON (no markdown):
{"replies":["reply 1 text","reply 2 text","reply 3 text"]}`,
    }],
  });

  const text = msg.content[0].type === 'text' ? msg.content[0].text : '{"replies":[]}';
  try {
    const parsed = JSON.parse(text);
    return parsed.replies ?? [];
  } catch {
    return [];
  }
}

export async function optimizeFlowNode(
  message: string,
  nodeName: string,
  stageLabel: string,
  buttons: Array<{ label: string }>,
): Promise<string> {
  const client = getClient();
  const buttonList = buttons.length > 0 ? `Buttons shown: ${buttons.map(b => b.label).join(' | ')}` : 'No buttons (awaits typed reply)';

  const msg = await client.messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: 1200,
    system: `You are a WhatsApp messaging expert for B2B manufacturing sales. You write messages that are clear, concise, engaging, and drive action. Use emojis strategically. Maintain the {{placeholder}} tokens exactly as they are — do not alter them.`,
    messages: [{
      role: 'user',
      content: `Rewrite this WhatsApp automation message to be more compelling and action-driving.

Node: ${nodeName}
Stage: ${stageLabel}
${buttonList}

Current message:
---
${message}
---

Rules:
- Keep the same meaning and flow structure
- Keep ALL {{placeholder}} tokens exactly as-is (e.g. {{firstName}}, {{companyName}})
- Keep the same numbered options/buttons if they exist
- Make it more concise and punchy (reduce by ~20% if possible)
- Add urgency or clarity where it's weak
- Return ONLY the rewritten message text, no explanation, no quotes`,
    }],
  });

  const text = msg.content[0].type === 'text' ? msg.content[0].text : message;
  return text.trim();
}

// Fallback templates used when API key is not configured
export function fallbackPersona(company: string, problemStatement: string): PersonaData {
  return {
    industry: 'Technology',
    jobTitle: 'Marketing Manager',
    painPoints: [problemStatement.slice(0, 60) + '...', 'Scaling operations efficiently', 'Improving team productivity'],
    companySize: 'smb',
    decisionMakerLevel: 'medium',
    personaSummary: `${company} is looking to address challenges around: ${problemStatement.slice(0, 100)}. They are likely evaluating solutions to improve their operations.`,
  };
}

export function fallbackEmail(name: string, company: string, problemStatement: string, demoUrl: string): { subject: string; body: string } {
  return {
    subject: `How PatternLab can help ${company} with ${problemStatement.slice(0, 40)}...`,
    body: `Hi ${name},\n\nThank you for reaching out to PatternLab. I noticed your interest in addressing ${problemStatement.toLowerCase()} — this is exactly the kind of challenge we help companies like ${company} solve every day.\n\nOur platform is purpose-built for teams looking to streamline their operations and drive measurable results. I'd love to walk you through how we can specifically address your situation.\n\nBook a 20-minute demo and see it in action: ${demoUrl}\n\nLooking forward to connecting!\n\nThe PatternLab Team`,
  };
}
