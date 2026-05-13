export type TemplateCategory = 'cold-outreach' | 'follow-up' | 'demo-invite' | 'problem-focused' | 'roi-focused';

export interface EmailTemplate {
  id: string;
  name: string;
  category: TemplateCategory;
  subject: string;
  body: string;
  description: string;
}

export const TEMPLATE_CATEGORIES: Record<TemplateCategory, string> = {
  'cold-outreach': 'Cold Outreach',
  'follow-up': 'Follow-Up',
  'demo-invite': 'Demo Invite',
  'problem-focused': 'Problem-Focused',
  'roi-focused': 'ROI / Results',
};

export const EMAIL_TEMPLATES: EmailTemplate[] = [
  {
    id: 'cold-direct',
    name: 'Direct Cold Outreach',
    category: 'cold-outreach',
    description: 'Straight-to-the-point intro that quickly states value.',
    subject: 'Quick question about {{company}}',
    body: `Hi {{name}},\n\nI noticed {{company}} is dealing with {{problem}} — this is something we help companies solve every day at PatternLab.\n\nOur platform automates the heavy lifting so your team can focus on what actually moves the needle.\n\nWould a 20-minute call make sense to explore if we can help?\n\nBook here: https://calendly.com/patternlab/demo\n\n— The PatternLab Team`,
  },
  {
    id: 'cold-question',
    name: 'Question-Led Cold Outreach',
    category: 'cold-outreach',
    description: 'Opens with a relevant question to spark curiosity.',
    subject: 'Is {{company}} still dealing with {{problem}}?',
    body: `Hi {{name}},\n\nQuick question — is {{company}} still struggling with {{problem}}?\n\nWe work with teams just like yours and have seen this challenge slow down revenue growth significantly. The good news: it's very solvable.\n\nI'd love to share a few ideas that have worked for similar companies. Worth a quick chat?\n\nBook a time here: https://calendly.com/patternlab/demo\n\n— The PatternLab Team`,
  },
  {
    id: 'problem-empathy',
    name: 'Problem-Focused (Empathy)',
    category: 'problem-focused',
    description: 'Leads with empathy around the specific pain point.',
    subject: "We've seen this challenge before at companies like {{company}}",
    body: `Hi {{name}},\n\nWe hear this a lot from teams in your space: {{problem}}.\n\nIt's a real bottleneck — and it compounds over time if left unaddressed.\n\nAt PatternLab, we've helped companies like yours cut through exactly this kind of friction. Our platform was designed specifically for this scenario.\n\nI'd love to show you what that could look like for {{company}}.\n\nBook a 20-min demo: https://calendly.com/patternlab/demo\n\nBest,\nThe PatternLab Team`,
  },
  {
    id: 'problem-insight',
    name: 'Problem-Focused (Insight)',
    category: 'problem-focused',
    description: 'Shares a sharp insight about the problem to build credibility.',
    subject: 'Why most teams struggle with {{problem}}',
    body: `Hi {{name}},\n\nMost teams dealing with {{problem}} try to solve it by adding more headcount or more tools. Neither works long-term.\n\nThe real fix is a smarter workflow — and that's exactly what PatternLab was built for.\n\nWe've helped companies like {{company}} turn this challenge into a competitive advantage.\n\nI'd love to show you how in a focused 20-minute session.\n\nGrab a slot: https://calendly.com/patternlab/demo\n\n— The PatternLab Team`,
  },
  {
    id: 'roi-results',
    name: 'ROI / Results-Focused',
    category: 'roi-focused',
    description: 'Highlights measurable outcomes and business impact.',
    subject: 'How companies like {{company}} are seeing 3x ROI',
    body: `Hi {{name}},\n\nTeams dealing with {{problem}} often lose 10+ hours per week on manual work that could be automated.\n\nWith PatternLab, companies like yours have:\n• Reduced manual effort by 60%\n• Increased qualified pipeline by 2x\n• Cut response time from days to minutes\n\nI'd love to walk you through how we could drive similar results for {{company}}.\n\n20 minutes could change your team's quarter.\n\nBook here: https://calendly.com/patternlab/demo\n\n— The PatternLab Team`,
  },
  {
    id: 'roi-cost',
    name: 'Cost Savings-Focused',
    category: 'roi-focused',
    description: 'Frames the conversation around cost and efficiency gains.',
    subject: 'The hidden cost of {{problem}} for {{company}}',
    body: `Hi {{name}},\n\nHave you calculated what {{problem}} is actually costing {{company}} each quarter?\n\nBetween lost time, missed opportunities, and team frustration — it adds up faster than most leaders expect.\n\nPatternLab helps you reclaim that cost with automation that fits your existing workflow.\n\nLet me show you the numbers in a quick demo.\n\nPick a time: https://calendly.com/patternlab/demo\n\n— The PatternLab Team`,
  },
  {
    id: 'demo-casual',
    name: 'Casual Demo Invite',
    category: 'demo-invite',
    description: 'Low-pressure, conversational demo request.',
    subject: 'Worth a quick look, {{name}}?',
    body: `Hey {{name}},\n\nI know your inbox is full — I'll keep this short.\n\n{{company}} is dealing with {{problem}}, and I think there's a straightforward fix we can show you in 20 minutes.\n\nNo pitch deck. No pressure. Just a quick walkthrough of how PatternLab works and whether it's a fit.\n\nGrab a slot here: https://calendly.com/patternlab/demo\n\nThanks,\nThe PatternLab Team`,
  },
  {
    id: 'demo-value',
    name: 'Value-Led Demo Invite',
    category: 'demo-invite',
    description: 'Positions the demo itself as delivering immediate value.',
    subject: 'See exactly how to solve {{problem}} in 20 min',
    body: `Hi {{name}},\n\nI'd like to invite you to a personalised 20-minute demo built specifically around {{company}}'s challenge with {{problem}}.\n\nWe'll walk through:\n• How other teams in your space solved this\n• What the setup looks like (faster than you think)\n• Realistic outcomes you can expect in 90 days\n\nNo commitment required — just a focused look at whether PatternLab is the right fit.\n\nPick a time: https://calendly.com/patternlab/demo\n\n— The PatternLab Team`,
  },
  {
    id: 'followup-short',
    name: 'Short Follow-Up',
    category: 'follow-up',
    description: 'A brief, non-intrusive follow-up nudge.',
    subject: 'Following up — {{company}}',
    body: `Hi {{name}},\n\nJust following up on my previous note about {{problem}}.\n\nStill think there's a strong fit here — happy to make this easy with a short call whenever it works for you.\n\nLink: https://calendly.com/patternlab/demo\n\n— The PatternLab Team`,
  },
  {
    id: 'followup-value',
    name: 'Value-Add Follow-Up',
    category: 'follow-up',
    description: 'Re-engages with a relevant insight or resource.',
    subject: 'One thing that might help {{company}}',
    body: `Hi {{name}},\n\nI wanted to share something relevant to the challenge you're facing with {{problem}}.\n\nWe recently put together a breakdown of how teams in your space tackled this exact issue — the results were significant.\n\nWorth a quick 20-minute call to see if a similar approach could work for {{company}}?\n\nBook here: https://calendly.com/patternlab/demo\n\nBest,\nThe PatternLab Team`,
  },
];
