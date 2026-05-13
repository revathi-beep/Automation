'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { PersonaData } from '@/lib/types';

interface Lead {
  id: number;
  name: string;
  email: string;
  phone: string;
  job_title: string | null;
  problem_statement: string;
  stage: string;
  priority: string;
  persona_data: string | null;
  industry: string | null;
  created_at: string;
}

interface Conversation {
  id: number;
  lead_id: number;
  lead_name: string;
  lead_email: string;
  lead_job_title: string | null;
  channel: string;
  message: string;
  direction: string;
  subject: string | null;
  created_at: string;
}

const STAGE_STYLES: Record<string, string> = {
  new:            'bg-gray-100 text-gray-600',
  pending_review: 'bg-amber-50 text-amber-700 border border-amber-200',
  draft_rejected: 'bg-red-50 text-red-700 border border-red-200',
  email_sent:     'bg-blue-50 text-blue-700 border border-blue-200',
  replied:        'bg-green-50 text-green-700 border border-green-200',
  sdr_assigned:   'bg-violet-50 text-violet-700 border border-violet-200',
  completed:      'bg-green-100 text-green-700',
};
const STAGE_LABELS: Record<string, string> = {
  new: 'New', pending_review: 'Reviewing', draft_rejected: 'Needs Revision',
  email_sent: 'Email Sent', replied: 'Replied', sdr_assigned: 'SDR Assigned', completed: 'Completed',
};

const PRIORITY_CONFIG = {
  high:   { label: 'High',   cls: 'bg-red-50 text-red-600 border border-red-200',     dot: 'bg-red-500' },
  medium: { label: 'Medium', cls: 'bg-amber-50 text-amber-600 border border-amber-200', dot: 'bg-amber-400' },
  low:    { label: 'Low',    cls: 'bg-gray-100 text-gray-500 border border-gray-200',   dot: 'bg-gray-400' },
} as const;

const CHANNEL_ICONS: Record<string, string> = {
  email:    '✉️',
  whatsapp: '💬',
  sms:      '📱',
  call:     '📞',
};

const AVATAR_COLORS = ['bg-violet-100 text-violet-700', 'bg-green-100 text-green-700', 'bg-blue-100 text-blue-700', 'bg-orange-100 text-orange-700', 'bg-pink-100 text-pink-700'];

function parsePersona(raw: string | null): PersonaData | null {
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
}

function rel(dt: string) {
  const diff = Date.now() - new Date(dt).getTime();
  const m = Math.floor(diff / 60000), h = Math.floor(m / 60), d = Math.floor(h / 24);
  if (d > 0) return `${d}d ago`; if (h > 0) return `${h}h ago`; if (m > 0) return `${m}m ago`; return 'Just now';
}

function formatDate(dt: string) {
  return new Date(dt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export default function CompanyPage({ params }: { params: Promise<{ name: string }> }) {
  const { name } = use(params);
  const companyName = decodeURIComponent(name);
  const router = useRouter();

  const [leads, setLeads] = useState<Lead[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [channelFilter, setChannelFilter] = useState('all');
  const [selectedLeadId, setSelectedLeadId] = useState<number | null>(null);

  useEffect(() => {
    fetch(`/api/companies/${encodeURIComponent(companyName)}`)
      .then(r => r.json())
      .then(d => { setLeads(d.leads ?? []); setConversations(d.conversations ?? []); })
      .finally(() => setLoading(false));
  }, [companyName]);

  // Aggregate company info from best available persona
  const bestPersona: PersonaData | null = (() => {
    for (const l of leads) {
      const p = parsePersona(l.persona_data);
      if (p?.personaSummary) return p;
    }
    return null;
  })();

  const industry = bestPersona?.industry ?? leads.find(l => l.industry)?.industry ?? null;

  const filteredConversations = conversations.filter(c =>
    channelFilter === 'all' || c.channel === channelFilter
  );

  const filteredByLead = selectedLeadId
    ? filteredConversations.filter(c => c.lead_id === selectedLeadId)
    : filteredConversations;

  const channels = [...new Set(conversations.map(c => c.channel))];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-400 text-sm animate-pulse">
        Loading company data…
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top bar */}
      <div className="bg-white border-b border-gray-200 px-8 py-4 flex items-center gap-4 sticky top-0 z-10">
        <button
          onClick={() => router.back()}
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 transition-colors"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
          </svg>
          Back
        </button>
        <div className="w-px h-5 bg-gray-200" />
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-violet-100 flex items-center justify-center text-lg font-bold text-violet-700 shrink-0">
            {companyName.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-gray-900 truncate">{companyName}</h1>
            {industry && <p className="text-xs text-gray-500">{industry}</p>}
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <span className="bg-gray-100 rounded-full px-2.5 py-1 font-medium">{leads.length} lead{leads.length !== 1 ? 's' : ''}</span>
          <span className="bg-gray-100 rounded-full px-2.5 py-1 font-medium">{conversations.length} message{conversations.length !== 1 ? 's' : ''}</span>
        </div>
      </div>

      <div className="p-8 space-y-6 max-w-7xl mx-auto">
        {/* Top row: Company Info + Key Decision Makers */}
        <div className="grid grid-cols-5 gap-5">

          {/* Company Info */}
          <div className="col-span-2 bg-white rounded-xl border border-gray-200 shadow-sm p-5 space-y-4">
            <h2 className="text-sm font-bold text-gray-800 uppercase tracking-wide">Company Info</h2>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-gray-400 mb-0.5">Industry</p>
                <p className="text-sm font-medium text-gray-700">{industry ?? '—'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-0.5">Company Size</p>
                <p className="text-sm font-medium text-gray-700 capitalize">{bestPersona?.companySize ?? '—'}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-0.5">Total Leads</p>
                <p className="text-sm font-medium text-gray-700">{leads.length}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400 mb-0.5">Conversations</p>
                <p className="text-sm font-medium text-gray-700">{conversations.length}</p>
              </div>
            </div>

            {bestPersona?.personaSummary && (
              <div>
                <p className="text-xs text-gray-400 mb-1.5">About</p>
                <p className="text-sm text-gray-600 leading-relaxed">{bestPersona.personaSummary}</p>
              </div>
            )}

            {bestPersona?.painPoints?.length ? (
              <div>
                <p className="text-xs text-gray-400 mb-2">Pain Points</p>
                <div className="flex flex-wrap gap-1.5">
                  {bestPersona.painPoints.map((p, i) => (
                    <span key={i} className="px-2 py-0.5 bg-red-50 border border-red-100 rounded-full text-xs text-red-600">{p}</span>
                  ))}
                </div>
              </div>
            ) : null}
          </div>

          {/* Key Decision Makers */}
          <div className="col-span-3 bg-white rounded-xl border border-gray-200 shadow-sm p-5">
            <h2 className="text-sm font-bold text-gray-800 uppercase tracking-wide mb-4">Key Decision Makers</h2>
            <div className="space-y-3">
              {leads.map((lead, idx) => {
                const persona = parsePersona(lead.persona_data);
                const title = persona?.jobTitle || lead.job_title;
                const pCfg = PRIORITY_CONFIG[(lead.priority as keyof typeof PRIORITY_CONFIG) ?? 'medium'] ?? PRIORITY_CONFIG.medium;
                const isActive = selectedLeadId === lead.id;
                return (
                  <button
                    key={lead.id}
                    onClick={() => setSelectedLeadId(isActive ? null : lead.id)}
                    className={`w-full text-left flex items-start gap-3 p-3.5 rounded-xl border transition-all ${isActive ? 'border-violet-300 bg-violet-50' : 'border-gray-100 hover:border-gray-200 hover:bg-gray-50'}`}
                  >
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${AVATAR_COLORS[lead.id % AVATAR_COLORS.length]}`}>
                      {lead.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-gray-900">{lead.name}</span>
                        {title && <span className="text-xs text-gray-500">{title}</span>}
                      </div>
                      <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">{lead.problem_statement || lead.email}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${pCfg.cls}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${pCfg.dot}`} />
                        {pCfg.label}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STAGE_STYLES[lead.stage] ?? 'bg-gray-100 text-gray-500'}`}>
                        {STAGE_LABELS[lead.stage] ?? lead.stage}
                      </span>
                    </div>
                  </button>
                );
              })}
              {leads.length === 0 && <p className="text-sm text-gray-400 text-center py-4">No leads for this company.</p>}
            </div>
          </div>
        </div>

        {/* All Conversations */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <div className="flex items-center gap-3">
              <h2 className="text-sm font-bold text-gray-800 uppercase tracking-wide">All Conversations</h2>
              <span className="text-xs text-gray-400 bg-gray-100 rounded-full px-2 py-0.5">{filteredByLead.length}</span>
              {selectedLeadId && (
                <span className="text-xs text-violet-600 bg-violet-50 border border-violet-200 rounded-full px-2 py-0.5 flex items-center gap-1">
                  {leads.find(l => l.id === selectedLeadId)?.name}
                  <button onClick={() => setSelectedLeadId(null)} className="hover:text-violet-800">×</button>
                </span>
              )}
            </div>
            {/* Channel filter */}
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setChannelFilter('all')}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${channelFilter === 'all' ? 'bg-violet-600 text-white' : 'text-gray-500 hover:bg-gray-100'}`}
              >
                All
              </button>
              {channels.map(ch => (
                <button
                  key={ch}
                  onClick={() => setChannelFilter(ch)}
                  className={`flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-medium capitalize transition-colors ${channelFilter === ch ? 'bg-violet-600 text-white' : 'text-gray-500 hover:bg-gray-100'}`}
                >
                  {CHANNEL_ICONS[ch] ?? '💬'} {ch}
                </button>
              ))}
            </div>
          </div>

          {filteredByLead.length === 0 ? (
            <div className="text-center py-12 text-gray-400 text-sm">No conversations yet.</div>
          ) : (
            <div className="divide-y divide-gray-50">
              {filteredByLead.map((conv, idx) => {
                const isOut = conv.direction === 'outbound';
                const prevDate = idx > 0 ? new Date(filteredByLead[idx - 1].created_at).toDateString() : null;
                const thisDate = new Date(conv.created_at).toDateString();
                const showDateDivider = prevDate !== thisDate;
                return (
                  <div key={conv.id}>
                    {showDateDivider && (
                      <div className="flex items-center gap-3 px-5 py-2 bg-gray-50">
                        <div className="flex-1 h-px bg-gray-200" />
                        <span className="text-xs text-gray-400 font-medium shrink-0">
                          {new Date(conv.created_at).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
                        </span>
                        <div className="flex-1 h-px bg-gray-200" />
                      </div>
                    )}
                    <div className={`flex gap-4 px-5 py-4 ${isOut ? 'bg-white' : 'bg-gray-50/50'}`}>
                      {/* Direction indicator */}
                      <div className="flex flex-col items-center gap-1 shrink-0 pt-0.5">
                        <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${isOut ? 'bg-violet-100 text-violet-700' : 'bg-green-100 text-green-700'}`}>
                          {isOut ? '→' : '←'}
                        </div>
                      </div>
                      {/* Content */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <span className="text-sm font-semibold text-gray-800">
                            {isOut ? 'PatternLab' : conv.lead_name}
                          </span>
                          {!isOut && conv.lead_job_title && (
                            <span className="text-xs text-gray-400">· {conv.lead_job_title}</span>
                          )}
                          <span className="text-xs px-1.5 py-0.5 rounded bg-gray-100 text-gray-500 capitalize">
                            {CHANNEL_ICONS[conv.channel]} {conv.channel}
                          </span>
                          {conv.subject && (
                            <span className="text-xs text-gray-400 italic truncate max-w-xs">"{conv.subject}"</span>
                          )}
                        </div>
                        <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap break-words">{conv.message}</p>
                      </div>
                      {/* Time + lead name */}
                      <div className="text-right shrink-0">
                        <p className="text-xs text-gray-400">{rel(conv.created_at)}</p>
                        <p className="text-xs text-gray-300 mt-0.5">{conv.lead_name}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
