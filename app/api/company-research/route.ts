import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';

export async function POST(req: NextRequest) {
  const { company } = await req.json();
  if (!company?.trim()) return NextResponse.json({ error: 'Company name required' }, { status: 400 });

  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({
      overview: `${company} is a company in our lead database.`,
      founded: 'Not available',
      manufacturing_type: 'Not available',
      working_hours: 'Not available',
      manufacturing_units: 'Not available',
      industry: 'Not available',
      employees: 'Not available',
      headquarters: 'Not available',
      note: 'Add ANTHROPIC_API_KEY to .env.local for AI-powered company research.',
    });
  }

  try {
    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    const response = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 1024,
      messages: [{
        role: 'user',
        content: `Research the company "${company}" and return ONLY a JSON object with these fields:
{
  "overview": "2-3 sentence company overview",
  "founded": "founded year or decade",
  "manufacturing_type": "manufacturing model/type (e.g. discrete, process, contract, OEM, hybrid — or 'Not a manufacturer' if applicable)",
  "working_hours": "typical shift patterns or working hours",
  "manufacturing_units": "number of manufacturing plants or production facilities",
  "industry": "specific industry sector",
  "employees": "approximate headcount",
  "headquarters": "HQ city and country"
}
Return ONLY valid JSON, no markdown, no extra text. Use "Unknown" for any field where information is not publicly known.`,
      }],
    });

    const text = response.content[0].type === 'text' ? response.content[0].text.trim() : '{}';
    const cleaned = text.replace(/^```json?\n?/, '').replace(/\n?```$/, '');
    return NextResponse.json(JSON.parse(cleaned));
  } catch {
    return NextResponse.json({ error: 'Research failed. Check your API key.' }, { status: 500 });
  }
}
