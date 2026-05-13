import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import { researchPersona, generatePersonalisedEmail, fallbackPersona, fallbackEmail } from '@/lib/ai';
import { getNode, buildFlowData } from '@/lib/wa-flow';

export async function GET() {
  try {
    const db = getDb();
    const leads = db.prepare('SELECT * FROM leads ORDER BY created_at DESC').all();
    return NextResponse.json(leads);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Failed to fetch leads' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { name, company_name, email, phone, problem_statement, job_title } = await req.json();
    if (!name || !company_name || !email || !phone) {
      return NextResponse.json({ error: 'Name, company, email and phone are required' }, { status: 400 });
    }

    const db = getDb();
    const demoUrl = process.env.DEMO_BOOKING_URL || 'https://calendly.com/patternlab/demo';

    // Insert lead at 'new' stage
    const leadRes = db.prepare(
      `INSERT INTO leads (name, company_name, email, phone, problem_statement, job_title, stage, wa_enrolled)
       VALUES (?, ?, ?, ?, ?, ?, 'new', 1)`
    ).run(name, company_name, email, phone, problem_statement || '', job_title || null);
    const leadId = leadRes.lastInsertRowid as number;

    // Enroll in WhatsApp flow — starts at 'welcome' node
    db.prepare(`INSERT INTO whatsapp_flows (lead_id, phone, status, current_node, collected_data, node_entered_at) VALUES (?, ?, 'enrolled', 'welcome', '{}', CURRENT_TIMESTAMP)`).run(leadId, phone);
    const welcomeNode = getNode('welcome');
    const welcomeMsg = welcomeNode ? welcomeNode.getMessage(buildFlowData({ name, company_name, industry: null }, {})) : '';
    db.prepare(`INSERT INTO conversations (lead_id, channel, message, direction) VALUES (?, 'whatsapp', ?, 'outbound')`).run(leadId, welcomeMsg);

    // Store lead profile in CRM (mock)
    console.log(`[CRM] Storing lead profile for ${name} at ${company_name}`);

    // AI track: persona research → email generation
    let persona = fallbackPersona(company_name, problem_statement);
    let emailContent = fallbackEmail(name, company_name, problem_statement, demoUrl);
    let usedAI = false;

    try {
      persona = await researchPersona(company_name, problem_statement);
      emailContent = await generatePersonalisedEmail(name, company_name, problem_statement, persona, demoUrl);
      usedAI = true;
    } catch (aiErr) {
      console.warn('[AI] Using fallback (no API key or error):', (aiErr as Error).message);
    }

    // Update lead with persona data
    db.prepare(
      `UPDATE leads SET persona_data=?, job_title=?, industry=?, stage='pending_review' WHERE id=?`
    ).run(JSON.stringify(persona), persona.jobTitle, persona.industry, leadId);

    // Create email draft
    const draftRes = db.prepare(
      `INSERT INTO email_drafts (lead_id, subject, body, status) VALUES (?, ?, ?, 'draft')`
    ).run(leadId, emailContent.subject, emailContent.body);

    const lead = db.prepare('SELECT * FROM leads WHERE id = ?').get(leadId);
    return NextResponse.json({ lead, emailDraftId: draftRes.lastInsertRowid, usedAI }, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Failed to create lead' }, { status: 500 });
  }
}
