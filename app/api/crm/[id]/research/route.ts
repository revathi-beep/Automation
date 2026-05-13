import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import Anthropic from '@anthropic-ai/sdk';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const db = getDb();
  const deal = db.prepare('SELECT * FROM crm_deals WHERE id=?').get(parseInt(id)) as {
    id: number; company_name: string; contact_name: string; job_title: string;
  } | undefined;
  if (!deal) return NextResponse.json({ error: 'Deal not found' }, { status: 404 });

  const { type } = await req.json() as { type: 'company' | 'person' };

  const fallbackCompany = {
    overview: `${deal.company_name} is in our CRM pipeline. Add ANTHROPIC_API_KEY to .env.local for AI research.`,
    founded: 'Unknown', industry: 'Unknown', manufacturingModel: 'Unknown',
    companySize: 'Unknown', headquarters: 'Unknown', keyProducts: 'Unknown', recentNews: 'Unknown',
  };
  const fallbackPerson = {
    background: `${deal.contact_name} is a ${deal.job_title || 'professional'} at ${deal.company_name}. Add ANTHROPIC_API_KEY for AI research.`,
    roleDescription: 'Unknown', seniorityLevel: 'Unknown',
    painPoints: ['Configure ANTHROPIC_API_KEY in .env.local for real AI research'],
    motivations: 'Unknown', engagementTips: 'Unknown', buyingInfluence: 'Unknown',
  };

  if (!process.env.ANTHROPIC_API_KEY) {
    const research = type === 'company' ? fallbackCompany : fallbackPerson;
    const field = type === 'company' ? 'company_research' : 'person_research';
    db.prepare(`UPDATE crm_deals SET ${field}=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`)
      .run(JSON.stringify(research), parseInt(id));
    return NextResponse.json({ research });
  }

  try {
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

    const prompt = type === 'company'
      ? `Research the company "${deal.company_name}". Return ONLY a JSON object (no markdown, no code blocks):
{
  "overview": "2-3 sentence overview of what they do",
  "founded": "founding year or decade",
  "industry": "primary industry sector",
  "manufacturingModel": "business or manufacturing model type",
  "companySize": "estimated headcount range",
  "headquarters": "HQ city and country",
  "keyProducts": "main products or services",
  "recentNews": "recent notable news or developments"
}
Use "Unknown" for unavailable fields.`
      : `Research the professional profile of "${deal.contact_name}", ${deal.job_title || 'a professional'} at "${deal.company_name}". Return ONLY a JSON object (no markdown, no code blocks):
{
  "background": "likely professional background and career path for this role",
  "roleDescription": "what this role typically involves at this type of company",
  "seniorityLevel": "decision-making level (Decision Maker / Influencer / Champion / End User)",
  "painPoints": ["pain point 1", "pain point 2", "pain point 3"],
  "motivations": "what professionally drives someone in this position",
  "engagementTips": "best approach and tone to engage this person type",
  "buyingInfluence": "their likely influence on purchasing decisions"
}`;

    const response = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 1024,
      messages: [{ role: 'user', content: prompt }],
    });

    const text = response.content[0].type === 'text' ? response.content[0].text.trim() : '{}';
    const cleaned = text.replace(/^```json?\n?/, '').replace(/\n?```$/, '').trim();
    const research = JSON.parse(cleaned);

    const field = type === 'company' ? 'company_research' : 'person_research';
    db.prepare(`UPDATE crm_deals SET ${field}=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`)
      .run(JSON.stringify(research), parseInt(id));

    return NextResponse.json({ research });
  } catch (err) {
    console.error('[CRM Research]', err);
    return NextResponse.json({ error: 'Research failed' }, { status: 500 });
  }
}
