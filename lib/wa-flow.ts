export interface FlowData {
  leadName: string;
  firstName: string;
  companyName: string;
  industry?: string;
  painPoint?: string;
  revenue?: string;
  wipValue?: string;
  otdRate?: string;
  assessmentDate?: string;
  expertName?: string;
  machineCount?: string;
  nurtureFreq?: string;
}

export interface FlowButton {
  value: string;
  label: string;
  next: string;
  storeAs?: { field: string; value: string };
}

export interface FlowNode {
  id: string;
  name: string;
  stage: number;
  getMessage: (d: FlowData) => string;
  buttons?: FlowButton[];
  noReplyAfterHours?: number;
  noReplyNext?: string;
  awaitsFreeText?: boolean;
  freeTextPrompt?: string;
  freeTextField?: string;
  freeTextNext?: string;
  delayHours?: number;
  isTerminal?: boolean;
}

export const FLOW_NODES: Record<string, FlowNode> = {
  welcome: {
    id: 'welcome',
    name: 'Welcome & Intent Selection',
    stage: 1,
    getMessage: (d) =>
      `👋 Hi ${d.firstName}!\n\nMost manufacturers are losing lakhs every month to the *Late Order Tax* — the hidden cost of schedules that look fine in your ERP but fall apart on the shop floor.\n\n🏭 We deploy in just 5 days. No production disruption. No replacement of your existing ERP.\n\nWhat would you like to explore first?\n1️⃣  See how the Late Order Tax is bleeding your factory\n2️⃣  Understand how PatternLab works (4-step process)\n3️⃣  See results — manufacturers like yours\n4️⃣  Get my personalised Capital Liberation Report\n5️⃣  Book a Free Pilot / Capacity Assessment (5 days, no disruption)`,
    buttons: [
      { value: '1', label: '1️⃣ Late Order Tax', next: 'lot_tax' },
      { value: '2', label: '2️⃣ How PatternLab Works', next: 'how_works' },
      { value: '3', label: '3️⃣ See Results', next: 'results' },
      { value: '4', label: '4️⃣ Capital Liberation Report', next: 'capital_report_intro' },
      { value: '5', label: '5️⃣ Book Free Assessment', next: 'assessment' },
    ],
    noReplyAfterHours: 24,
    noReplyNext: 'industry_qual',
  },

  lot_tax: {
    id: 'lot_tax',
    name: 'Late Order Tax',
    stage: 1,
    getMessage: () =>
      `*The Late Order Tax — How It Works Against You*\n\nHere's the real picture most manufacturers don't see until it's too late:\n\n🔴 *The ERP Gap:* Your ERP shows Order #1042 ships Monday. Reality? It ships Wednesday. That 2-day gap is where every late delivery is born.\n\nHere's where the money bleeds:\n💸 *Working Capital Drag* — Late orders sit in WIP & AR ~21 days longer. That's cash locked on your shop floor instead of in your account.\n💸 *Expediting Tax* — Rush freight, overtime, emergency raw material at premium prices. ~3–5% of all late-order revenue, wasted.\n💸 *Customer Churn Risk* — ~5–8% of late revenue quietly walks to a competitor each year.\n\n*Which of these hits your factory hardest?*\n1️⃣  Working Capital — cash stuck in WIP/inventory\n2️⃣  Expediting costs — firefighting every week\n3️⃣  Customer churn — losing orders to competitors\n4️⃣  All of the above\n5️⃣  My deliveries are on time — show me how to maintain it`,
    buttons: [
      { value: '1', label: '1️⃣ Working Capital', next: 'pain_followup', storeAs: { field: 'painPoint', value: 'Working Capital Drag' } },
      { value: '2', label: '2️⃣ Expediting Costs', next: 'pain_followup', storeAs: { field: 'painPoint', value: 'Expediting Tax' } },
      { value: '3', label: '3️⃣ Customer Churn', next: 'pain_followup', storeAs: { field: 'painPoint', value: 'Customer Churn Risk' } },
      { value: '4', label: '4️⃣ All of the above', next: 'pain_followup', storeAs: { field: 'painPoint', value: 'All Pain Points' } },
      { value: '5', label: '5️⃣ On-time — maintain it', next: 'pain_followup', storeAs: { field: 'painPoint', value: 'On-Time Delivery Maintenance' } },
    ],
  },

  pain_followup: {
    id: 'pain_followup',
    name: 'Pain Follow-up',
    stage: 2,
    getMessage: (d) =>
      `✅ Got it — *${d.painPoint || 'that pain point'}* is exactly where PatternLab drives the fastest ROI.\n\nHere's the math for a manufacturer at your scale:\n📐 If 20% of your orders are late:\n→ Working capital drag:  ₹[amount] locked annually\n→ Expediting costs:      ₹[amount] wasted annually\n→ Churn risk:            ₹[amount] at risk annually\n\nPatternLab customers at 95% OTD typically free up ₹[amount] in combined annual impact.\n\n🎯 Want to calculate YOUR actual number?\n1️⃣  Yes — give me my personalised Capital Report\n2️⃣  Show me how PatternLab achieves this\n3️⃣  Book my Free Capacity Assessment directly`,
    buttons: [
      { value: '1', label: '1️⃣ Capital Report', next: 'capital_report_intro' },
      { value: '2', label: '2️⃣ How PatternLab Works', next: 'how_works' },
      { value: '3', label: '3️⃣ Book Assessment', next: 'assessment' },
    ],
  },

  how_works: {
    id: 'how_works',
    name: 'How PatternLab Works',
    stage: 2,
    getMessage: () =>
      `⚙️ *How PatternLab Turns Machine Reality into On-Time Delivery*\n\nWe work in 4 steps — no ERP replacement, no production disruption:\n\n01 🎯 *CAPTURE* — PatternClip sensors attach to your machines. Plug-and-play. 1 day to deploy.\n→ Measures real cycle times, idle gaps, changeover patterns.\n\n02 🧠 *LEARN* — Our Capacity Engine converts raw machine data into actual usable capacity.\n→ Not the theoretical numbers your ERP assumes. What your machines *actually* do.\n\n03 🗺️ *MAP* — Every order is mapped against real capacity.\n→ Multi-strategy finite scheduling, material checks, routing constraints.\n\n04 🔄 *ADAPT* — Plans update live as reality changes.\n→ Rush orders? Machine breakdown? Material delay? Full ripple analysis in seconds.\n\n📍 Result: Schedules that hold. 94–97% OTD. Proven across packaging, pharma, food & beverage, and automotive.\n\nWhat would you like next?\n1️⃣  See results from manufacturers like me\n2️⃣  Calculate my Late Order Tax\n3️⃣  Book my Free 5-Day Pilot / Capacity Assessment directly`,
    buttons: [
      { value: '1', label: '1️⃣ See Results', next: 'results' },
      { value: '2', label: '2️⃣ Late Order Tax', next: 'lot_tax' },
      { value: '3', label: '3️⃣ Book Assessment', next: 'assessment' },
    ],
  },

  results: {
    id: 'results',
    name: 'Real Results',
    stage: 3,
    getMessage: () =>
      `🏆 *Real Results from Real Manufacturers*\n\nHere's what PatternLab customers achieved after deployment:\n\n📦 *Flexible Packaging Plant (Hyderabad)*\n✅ OTD improved from 74% → 96% in 60 days\n✅ WIP inventory reduced by 31%\n\nWhich industry is closest to yours?\n1️⃣  Flexible Packaging\n2️⃣  Pharma & Life Sciences\n3️⃣  Food & Beverage\n4️⃣  Automotive / Metal\n5️⃣  Other manufacturing`,
    buttons: [
      { value: '1', label: '1️⃣ Flexible Packaging', next: 'story_followup', storeAs: { field: 'industry', value: 'Flexible Packaging' } },
      { value: '2', label: '2️⃣ Pharma & Life Sciences', next: 'story_followup', storeAs: { field: 'industry', value: 'Pharma & Life Sciences' } },
      { value: '3', label: '3️⃣ Food & Beverage', next: 'story_followup', storeAs: { field: 'industry', value: 'Food & Beverage' } },
      { value: '4', label: '4️⃣ Automotive / Metal', next: 'story_followup', storeAs: { field: 'industry', value: 'Automotive & Metal' } },
      { value: '5', label: '5️⃣ Other manufacturing', next: 'story_followup', storeAs: { field: 'industry', value: 'Other Manufacturing' } },
    ],
  },

  story_followup: {
    id: 'story_followup',
    name: 'Story Follow-up',
    stage: 3,
    getMessage: (d) =>
      `📋 Great — *${d.industry || 'your industry'}* is one of our strongest deployment areas.\n\nManufacturers in this segment typically see their first measurable OTD improvement in Days 6–30 of our pilot.\n\nWant to see if your factory qualifies for a 5-Day Pilot?\n1️⃣  Yes — tell me about the pilot\n2️⃣  Calculate my potential savings first\n3️⃣  Book a call with your team`,
    buttons: [
      { value: '1', label: '1️⃣ Tell me about the pilot', next: 'assessment' },
      { value: '2', label: '2️⃣ Calculate savings', next: 'capital_report_intro' },
      { value: '3', label: '3️⃣ Book a call', next: 'booking_confirmation' },
    ],
  },

  capital_report_intro: {
    id: 'capital_report_intro',
    name: 'Capital Liberation Report',
    stage: 4,
    getMessage: () =>
      `💰 *Your Personalised Capital Liberation Report*\n\nThis is PatternLab's free diagnostic — it calculates exactly how much the Late Order Tax is costing your factory every year.\n\nThe report covers:\n1. Working Capital Drag (cash locked in WIP + AR)\n2. Expediting Tax (rush costs, overtime, premium procurement)\n3. Revenue at Risk from Churn\n\n📲 I need 3 numbers from you. Takes under 2 minutes.\n\n➡️ *Question 1:* What is your approximate annual manufacturing revenue?\n(e.g., ₹50 Cr, ₹200 Cr — type your answer below)`,
    awaitsFreeText: true,
    freeTextPrompt: 'Type your annual revenue (e.g. ₹50 Cr)',
    freeTextField: 'revenue',
    freeTextNext: 'capital_report_q2',
  },

  capital_report_q2: {
    id: 'capital_report_q2',
    name: 'Capital Report Q2',
    stage: 4,
    getMessage: (d) =>
      `✅ Got it — ₹${d.revenue || '[your revenue]'}.\n\n➡️ *Question 2:* What is the approximate value of your WIP + Finished Goods inventory right now?\n(Check your balance sheet under Inventories — use your best estimate)`,
    awaitsFreeText: true,
    freeTextPrompt: 'Type your WIP + FG inventory value',
    freeTextField: 'wipValue',
    freeTextNext: 'capital_report_q3',
  },

  capital_report_q3: {
    id: 'capital_report_q3',
    name: 'Capital Report Q3',
    stage: 4,
    getMessage: () =>
      `➡️ *Question 3 (the key number):* What is your current on-time delivery rate?\n(e.g., 78%, 85%, 92% — be honest, this is the key number)`,
    awaitsFreeText: true,
    freeTextPrompt: 'Type your current OTD rate (e.g. 82%)',
    freeTextField: 'otdRate',
    freeTextNext: 'capital_report_result',
  },

  capital_report_result: {
    id: 'capital_report_result',
    name: 'Capital Report Result',
    stage: 4,
    getMessage: (d) =>
      `📊 *Your Capital Liberation Report — ${d.companyName}*\n\nBased on your inputs:\n• Annual Revenue: ₹${d.revenue || '[X]'}\n• WIP + FG Inventory: ₹${d.wipValue || '[X]'}\n• Current OTD Rate: ${d.otdRate || '[X]'}\n\n*Estimated Annual Impact of the Late Order Tax:*\n💸 Working Capital Drag: ~₹[calculated]\n💸 Expediting Tax: ~₹[calculated]\n💸 Revenue at Churn Risk: ~₹[calculated]\n\n🎯 *If PatternLab moves your OTD to 95%:*\nAnnual Capital Liberated: ₹[Liberated Amount]\n\n📌 These are directional benchmarks. The 5-Day Pilot replaces every estimate with your actual machine data.\n\nWhat would you like to do next?\n1️⃣  Book a Free Capacity Assessment to validate this\n2️⃣  Speak with a PatternLab expert\n3️⃣  Download the full Capital Report (PDF to your email)`,
    buttons: [
      { value: '1', label: '1️⃣ Book Free Assessment', next: 'booking_confirmation' },
      { value: '2', label: '2️⃣ Speak with expert', next: 'booking_confirmation' },
      { value: '3', label: '3️⃣ Download Report PDF', next: 'long_term_nurture' },
    ],
  },

  assessment: {
    id: 'assessment',
    name: 'Free Capacity Assessment',
    stage: 5,
    getMessage: () =>
      `🎯 *PatternLab Free Capacity Assessment — What It Includes*\n\nHere's exactly what you get — at no cost, no commitment:\n\n📅 *Day 1:* PatternClip sensors installed on your critical machines\n↳ Plug-and-play. No IT integration. No production stop.\n\n📅 *Days 2–5:* Live measurement of your real capacity\n↳ Actual cycle times, idle patterns, changeover durations\n↳ Not ERP theory — what your machines actually do\n\n📅 *Day 5:* Capacity Assessment Report delivered\n↳ Your real production capacity vs. what ERP assumes\n↳ Top 3 scheduling constraints costing you OTD\n↳ Verified version of your Capital Liberation figures\n\n🏭 Suitable for: Any machine type. Any ERP. Any manufacturing segment.\n\nShall we proceed?\n1️⃣  Yes — book my Free Capacity Assessment call\n2️⃣  I have more questions first\n3️⃣  Not right now — send me more information`,
    buttons: [
      { value: '1', label: '1️⃣ Book Assessment Call', next: 'booking_confirmation' },
      { value: '2', label: '2️⃣ More questions', next: 'welcome' },
      { value: '3', label: '3️⃣ Send more info', next: 'long_term_nurture' },
    ],
  },

  industry_qual: {
    id: 'industry_qual',
    name: 'Industry Qualification',
    stage: 2,
    getMessage: (d) =>
      `👋 Hi ${d.firstName} — I noticed you haven't had a chance to respond yet. That's completely fine! I just want to make sure I share the most relevant information for your factory.\n\nQuick question — *which type of manufacturing do you operate?*\n\n1️⃣  Flexible Packaging (printing, laminating, slitting, pouch-making)\n2️⃣  Pharma & Life Sciences (batch manufacturing, regulatory compliance)\n3️⃣  Food & Beverage (continuous/batch, shelf-life, allergen management)\n4️⃣  Automotive & Metal (assembly, JIT, complex BOMs)\n5️⃣  Other manufacturing\n6️⃣  I'm not in manufacturing — but I know someone who is`,
    buttons: [
      { value: '1', label: '1️⃣ Flexible Packaging', next: 'industry_specific', storeAs: { field: 'industry', value: 'Flexible Packaging' } },
      { value: '2', label: '2️⃣ Pharma & Life Sciences', next: 'industry_specific', storeAs: { field: 'industry', value: 'Pharma & Life Sciences' } },
      { value: '3', label: '3️⃣ Food & Beverage', next: 'industry_specific', storeAs: { field: 'industry', value: 'Food & Beverage' } },
      { value: '4', label: '4️⃣ Automotive & Metal', next: 'industry_specific', storeAs: { field: 'industry', value: 'Automotive & Metal' } },
      { value: '5', label: '5️⃣ Other manufacturing', next: 'industry_specific', storeAs: { field: 'industry', value: 'Other Manufacturing' } },
      { value: '6', label: '6️⃣ Not in manufacturing', next: 'long_term_nurture' },
    ],
    noReplyAfterHours: 48,
    noReplyNext: 'long_term_nurture',
  },

  industry_specific: {
    id: 'industry_specific',
    name: 'Industry-Specific Message',
    stage: 2,
    getMessage: (d) =>
      `✅ Perfect — *${d.industry || '[Industry]'}* is one of PatternLab's core deployment areas.\n\nManufacturers in ${d.industry || 'your sector'} typically face these delivery challenges:\n🔹 [Industry-specific pain point 1]\n🔹 [Industry-specific pain point 2]\n🔹 [Industry-specific pain point 3]\n\nPatternLab has a pre-configured scheduling engine tuned for ${d.industry || 'your'} constraints.\n\nWould you like to see how it works for your specific situation?\n1️⃣  Yes — show me ${d.industry || 'industry'}-specific solutions\n2️⃣  Book a Free Capacity Assessment\n3️⃣  See results from ${d.industry || 'similar'} manufacturers`,
    buttons: [
      { value: '1', label: '1️⃣ Industry Solutions', next: 'story_followup' },
      { value: '2', label: '2️⃣ Book Assessment', next: 'booking_confirmation' },
      { value: '3', label: '3️⃣ See Results', next: 'results' },
    ],
  },

  booking_confirmation: {
    id: 'booking_confirmation',
    name: 'Booking Confirmation',
    stage: 6,
    getMessage: () =>
      `✅ Excellent! Here's how to lock in your slot:\n\n📲 *Option A — Book directly:*\n[Calendly / Booking Link]\nPick a 20-minute slot that suits you\n\n📞 *Option B — We call you:*\nReply with your preferred time:\nMorning (9am–12pm) | Afternoon (12pm–4pm) | Evening (4pm–7pm)\nAnd your preferred day this week\n\nOur expert will be on the call to walk through:\n→ Your current delivery challenges\n→ Which machines we'd sensor first\n→ What your Day 5 report will include\n\nNo hard sell. Just facts and your factory's numbers.\n\n*Please reply with your preferred date & time slot:*`,
    awaitsFreeText: true,
    freeTextPrompt: 'Type your preferred date & time (e.g. Thursday 3pm)',
    freeTextField: 'assessmentDate',
    freeTextNext: 'assessment_confirmed',
  },

  assessment_confirmed: {
    id: 'assessment_confirmed',
    name: 'Assessment Confirmed',
    stage: 6,
    getMessage: (d) =>
      `✅ *Your Free Capacity Assessment is Confirmed!*\n\n📅 Date & Time: ${d.assessmentDate || '[Date & Time]'}\n👤 Expert: ${d.expertName || 'PatternLab Deployment Team'}\n📞 Format: Video call / Phone (your preference)\n\nTo make the most of our 20 minutes together, please share a couple of quick details.\n\nYou can type the pain points you'd like to discuss so your Account Manager can come prepared with immediate solutions for your team.\n\n*Please type your key challenges:*`,
    awaitsFreeText: true,
    freeTextPrompt: 'Describe your top challenges (machines, OTD issues, etc.)',
    freeTextField: 'machineCount',
    freeTextNext: 'pre_call_complete',
  },

  pre_call_complete: {
    id: 'pre_call_complete',
    name: 'Pre-Call Complete',
    stage: 6,
    getMessage: (d) =>
      `🙏 Thank you, ${d.firstName} — your Account Manager is now briefed on your setup.\n\nYou're all set for ${d.assessmentDate || '[Date & Time]'}. See you soon!\n\nReply *RESCHEDULE* anytime if you need to change the slot. 👋`,
    noReplyAfterHours: 20,
    noReplyNext: 'day_before_reminder',
  },

  day_before_reminder: {
    id: 'day_before_reminder',
    name: 'Day Before Reminder',
    stage: 6,
    getMessage: (d) =>
      `📅 *Quick reminder — your PatternLab Capacity Assessment is tomorrow!*\n\nDate: ${d.assessmentDate || '[Date]'}\nExpert: ${d.expertName || 'PatternLab Deployment Team'}\n\nYour Account Manager has reviewed your pre-call inputs and is preparing to discuss:\n→ Your biggest delivery challenges\n→ Real capacity baseline for your machines\n→ What your Day 5 report will look like\n\nNeed to reschedule? Reply *RESCHEDULE* and we'll sort a new time immediately.\n\nSee you tomorrow! 👋`,
  },

  post_assessment: {
    id: 'post_assessment',
    name: 'Post-Assessment Follow-up',
    stage: 6,
    getMessage: (d) =>
      `👋 Hi ${d.firstName} — great speaking with you today!\n\n📋 *What we covered:*\n→ Your top challenge: [Challenge from pre-call]\n→ Machines in scope: ${d.machineCount || '[Count]'}\n→ Estimated Late Order Tax: ₹[Amount]/year (to be verified in pilot)\n\n📎 *Resources mentioned:*\n→ [Relevant case study — same industry]\n→ [PatternLab product overview PDF]\n→ [Capital Liberation Report sent to your email]\n\nShall we lock in the 5-Day Pilot start date?\n1️⃣  Yes — confirm my pilot start date\n2️⃣  I need to discuss internally first\n3️⃣  Not moving forward right now`,
    buttons: [
      { value: '1', label: '1️⃣ Confirm Pilot', next: 'pilot_invitation' },
      { value: '2', label: '2️⃣ Discuss internally', next: 'internal_discussion' },
      { value: '3', label: '3️⃣ Not moving forward', next: 'long_term_nurture' },
    ],
    noReplyAfterHours: 24,
    noReplyNext: 'internal_discussion',
  },

  internal_discussion: {
    id: 'internal_discussion',
    name: 'Internal Discussion Support',
    stage: 6,
    getMessage: (d) =>
      `📄 Hi ${d.firstName} — totally understand. Big decisions need the right people in the room.\n\nTo make it easier to share internally, I've prepared:\n\n📊 *Executive Summary (1 page):*\n→ Your Late Order Tax estimate: ₹[Amount]\n→ Capital Liberation opportunity: ₹[Amount]/year\n→ 90-day implementation roadmap\n[Download PDF]\n\nWould it help to have a quick 15-minute call with your MD/CFO and our team together?\n1️⃣  Yes — let's set up a group call\n2️⃣  I'll handle the internal discussion\n3️⃣  Not moving forward right now`,
    buttons: [
      { value: '1', label: '1️⃣ Set up group call', next: 'booking_confirmation' },
      { value: '2', label: '2️⃣ Handle internally', next: 'pre_call_complete' },
      { value: '3', label: '3️⃣ Not moving forward', next: 'long_term_nurture' },
    ],
  },

  pilot_invitation: {
    id: 'pilot_invitation',
    name: '5-Day Pilot Invitation',
    stage: 7,
    getMessage: () =>
      `🚀 *Welcome to the PatternLab 5-Day Pilot!*\n\nHere's exactly what happens, day by day:\n\n📅 *Day 1 — Sensor Deployment*\nPatternClip sensors installed on your agreed machines.\nTime required from your team: ~2 hours. No production disruption.\n\n📅 *Days 2–4 — Baseline Measurement*\nReal cycle times, idle patterns, changeover durations captured.\nPatternLab Capacity Engine begins learning your factory's rhythm.\n\n📅 *Day 5 — Capacity Report & First Schedule*\nYour real capacity vs. ERP assumptions — side by side.\nFirst AI-generated schedule built on actual machine behavior.\nVerified Capital Liberation figure (your actual numbers, not benchmarks).\n\n🎯 *Pilot includes:*\n✅ Sensor hardware (retained by PatternLab post-pilot if not proceeding)\n✅ Full platform access for your team\n✅ Daily progress updates via WhatsApp\n✅ Final ROI analysis with your real data\n✅ No commitment beyond the 5 days\n\nShall we lock in a start date?\n1️⃣  Yes — confirm my pilot start date\n2️⃣  I need to check internal availability first\n3️⃣  Can I see the pilot agreement / terms?`,
    buttons: [
      { value: '1', label: '1️⃣ Confirm Pilot Start', next: 'pilot_confirmed' },
      { value: '2', label: '2️⃣ Check availability', next: 'internal_discussion' },
      { value: '3', label: '3️⃣ See terms', next: 'pilot_invitation' },
    ],
  },

  pilot_confirmed: {
    id: 'pilot_confirmed',
    name: 'Pilot Confirmed',
    stage: 7,
    getMessage: (d) =>
      `✅ *Pilot Confirmed — ${d.companyName}!*\n\n📅 Start Date: [Date]\n🏭 Site: [Location]\n⚙️ Machines: [Count] units\n👤 Your Contact: ${d.expertName || 'PatternLab Deployment Team'}\n\nYour PatternLab team will be in touch 24 hours before Day 1 to confirm sensor placement logistics.\n\n📊 During the pilot, you'll receive daily WhatsApp updates from us — just reply to this thread with any questions.\n\nWe're looking forward to showing you what your factory is really capable of. 💪`,
  },

  long_term_nurture: {
    id: 'long_term_nurture',
    name: 'Long-Term Nurture',
    stage: 7,
    getMessage: (d) =>
      `👍 Completely understood, ${d.firstName} — no pressure at all.\n\nManufacturing decisions take time, and we respect that.\n\nWould you like to stay on our occasional insights list? We share:\n📊 Manufacturing OTD benchmarks by industry (quarterly)\n💡 Case studies from factories in your segment\n📰 Working capital & supply chain intelligence\n\nWe send maybe 2–3 messages a month — all relevant, nothing promotional.\n\n1️⃣  Yes — keep me updated (2–3x/month)\n2️⃣  Only major updates — once a quarter\n3️⃣  No thank you — remove me`,
    buttons: [
      { value: '1', label: '1️⃣ Keep me updated', next: 'nurture_t1', storeAs: { field: 'nurtureFreq', value: '2-3x/month' } },
      { value: '2', label: '2️⃣ Quarterly only', next: 'nurture_t1', storeAs: { field: 'nurtureFreq', value: 'quarterly' } },
      { value: '3', label: '3️⃣ Remove me', next: 'unsubscribe' },
    ],
  },

  nurture_t1: {
    id: 'nurture_t1',
    name: 'Nurture Touchpoint 1',
    stage: 7,
    delayHours: 30 * 24,
    getMessage: (d) => {
      const month = new Date().toLocaleString('default', { month: 'long' });
      return `📊 *Manufacturing Delivery Benchmark — ${month} 2026*\n\nQuick insight from PatternLab's deployment data across 50+ plants:\n\nThe manufacturers consistently hitting 94%+ OTD share one thing in common:\nTheir schedules are built on *actual machine data* — not ERP capacity assumptions.\n\nThe average OTD gap between ERP-scheduled and sensor-scheduled factories: *+19 percentage points.*\n\nIs this something you'd like to revisit for ${d.companyName}?\n1️⃣  Yes — let's reconnect\n2️⃣  Not yet — check back next quarter\n3️⃣  Remove me from updates`;
    },
    buttons: [
      { value: '1', label: '1️⃣ Let\'s reconnect', next: 'welcome' },
      { value: '2', label: '2️⃣ Next quarter', next: 'nurture_t1' },
      { value: '3', label: '3️⃣ Remove me', next: 'unsubscribe' },
    ],
  },

  unsubscribe: {
    id: 'unsubscribe',
    name: 'Unsubscribe',
    stage: 7,
    getMessage: (d) =>
      `🚫 We respect your choice, ${d.firstName}.\n\nYou've been removed from our WhatsApp sequence — no more messages from us.\n\nBefore we go: would you still like to receive the occasional industry insight? No product messages — just relevant manufacturing data.\n\n1️⃣  Yes — industry updates only (monthly, max)\n2️⃣  No — completely remove me from all communications`,
    buttons: [
      { value: '1', label: '1️⃣ Industry updates only', next: 'nurture_t1' },
      { value: '2', label: '2️⃣ Complete removal', next: 'removed' },
    ],
  },

  removed: {
    id: 'removed',
    name: 'Removed',
    stage: 7,
    isTerminal: true,
    getMessage: (d) =>
      `You have been completely removed from all PatternLab communications. Goodbye, ${d.firstName}.`,
  },
};

export function getNode(id: string): FlowNode | undefined {
  return FLOW_NODES[id];
}

export function advanceByButton(
  currentNodeId: string,
  buttonValue: string,
  collected: Record<string, string>
): { nextNodeId: string; updatedData: Record<string, string> } {
  const node = FLOW_NODES[currentNodeId];
  if (!node?.buttons) return { nextNodeId: currentNodeId, updatedData: collected };
  const btn = node.buttons.find((b) => b.value === buttonValue);
  if (!btn) return { nextNodeId: currentNodeId, updatedData: collected };
  const updatedData = { ...collected };
  if (btn.storeAs) updatedData[btn.storeAs.field] = btn.storeAs.value;
  return { nextNodeId: btn.next, updatedData };
}

export function advanceByText(
  currentNodeId: string,
  text: string,
  collected: Record<string, string>
): { nextNodeId: string; updatedData: Record<string, string> } {
  const node = FLOW_NODES[currentNodeId];
  if (!node?.awaitsFreeText || !node.freeTextNext) {
    return { nextNodeId: currentNodeId, updatedData: collected };
  }
  const updatedData = { ...collected };
  if (node.freeTextField) updatedData[node.freeTextField] = text;
  return { nextNodeId: node.freeTextNext, updatedData };
}

export function buildFlowData(
  lead: { name: string; company_name: string; industry?: string | null },
  collected: Record<string, string>
): FlowData {
  const firstName = lead.name.split(' ')[0];
  return {
    leadName: lead.name,
    firstName,
    companyName: lead.company_name,
    industry: collected.industry || lead.industry || undefined,
    painPoint: collected.painPoint,
    revenue: collected.revenue,
    wipValue: collected.wipValue,
    otdRate: collected.otdRate,
    assessmentDate: collected.assessmentDate,
    expertName: collected.expertName || 'PatternLab Expert',
    machineCount: collected.machineCount,
    nurtureFreq: collected.nurtureFreq,
  };
}

export const STAGE_LABELS: Record<number, string> = {
  1: 'Awareness',
  2: 'Pain Recognition',
  3: 'Education',
  4: 'Social Proof',
  5: 'Personalisation',
  6: 'Assessment',
  7: 'Commitment',
};
