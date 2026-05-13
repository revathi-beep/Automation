'use client';
import { useEffect, useState, useCallback } from 'react';
import { Lead, EmailDraft, Conversation } from '@/lib/types';
import ComposeEmailModal from '@/components/ComposeEmailModal';
import ComposeWhatsAppModal from '@/components/ComposeWhatsAppModal';

interface WaFlow { id: number; phone: string; status: string; response: string | null; enrolled_at: string; }

interface LeadDetail {
  lead: Lead;
  drafts: EmailDraft[];
  conversations: Conversation[];
  waFlow: WaFlow | null;
}

interface Props {
  leadId: number | null;
  onClose: () => void;
  onAction: () => void;
}

function rel(d: string) {
  const diff = Date.now() - new Date(d).getTime(), m = Math.floor(diff / 60000), h = Math.floor(m / 60), days = Math.floor(h / 24);
  if (days > 0) return `${days}d ago`; if (h > 0) return `${h}h ago`; if (m > 0) return `${m}m ago`; return 'Just now';
}

const stageColors: Record<string, string> = {
  new: 'bg-gray-100 text-gray-600', pending_review: 'bg-amber-100 text-amber-700',
  draft_rejected: 'bg-red-100 text-red-700', email_sent: 'bg-blue-100 text-blue-700',
  replied: 'bg-green-100 text-green-700', sdr_assigned: 'bg-violet-100 text-violet-700', archived: 'bg-gray-100 text-gray-400',
};
const stageLabels: Record<string, string> = {
  new: 'New', pending_review: 'Pending Review', draft_rejected: 'Needs Revision',
  email_sent: 'Email Sent', replied: 'Replied', sdr_assigned: 'SDR Assigned', archived: 'Archived',
};

export default function LeadDetailPanel({ leadId, onClose, onAction }: Props) {
  const [data, setData] = useState<LeadDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [expandEmail, setExpandEmail] = useState(false);
  const [expandedConvId, setExpandedConvId] = useState<number | null>(null);
  const [showComposeEmail, setShowComposeEmail] = useState(false);
  const [showComposeWA, setShowComposeWA] = useState(false);

  const reload = useCallback(() => {
    if (!leadId) return;
    fetch(`/api/leads/${leadId}`).then(r => r.json()).then(setData);
  }, [leadId]);

  useEffect(() => {
    if (!leadId) { setData(null); return; }
    setLoading(true);
    fetch(`/api/leads/${leadId}`).then(r => r.json()).then(setData).finally(() => setLoading(false));
  }, [leadId]);

  if (!leadId) return null;

  async function approveLatestDraft() {
    const draft = data?.drafts.find(d => d.status === 'draft');
    if (!draft) return;
    setActionLoading('approve');
    await fetch(`/api/email-drafts/${draft.id}/approve`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ subject: draft.subject, body: draft.body }),
    });
    setActionLoading(null);
    reload(); onAction();
  }

  async function archiveLead() {
    if (!data) return;
    setActionLoading('archive');
    await fetch(`/api/leads/${data.lead.id}/archive`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'manual' }),
    });
    setActionLoading(null);
    onAction(); onClose();
  }

  const persona = data?.lead.persona_data ? (() => { try { return JSON.parse(data.lead.persona_data!); } catch { return null; } })() : null;
  const latestDraft = data?.drafts[0];

  return (
    <>
      {data && (
        <>
          <ComposeEmailModal
            isOpen={showComposeEmail}
            onClose={() => setShowComposeEmail(false)}
            onSent={() => { reload(); onAction(); }}
            leadId={data.lead.id}
            leadName={data.lead.name}
            leadEmail={data.lead.email}
            leadCompany={data.lead.company_name}
            leadProblem={data.lead.problem_statement}
          />
          <ComposeWhatsAppModal
            isOpen={showComposeWA}
            onClose={() => setShowComposeWA(false)}
            onSent={() => { reload(); onAction(); }}
            leadId={data.lead.id}
            leadName={data.lead.name}
            leadPhone={data.lead.phone}
          />
        </>
      )}

      <div className="fixed inset-0 bg-black/20 z-40" onClick={onClose} />
      <div className="fixed right-0 top-0 h-full w-[420px] bg-white shadow-2xl z-50 flex flex-col border-l border-gray-200 overflow-hidden">

        {/* Header */}
        <div className="flex items-start justify-between px-5 py-4 border-b border-gray-100 shrink-0">
          <div className="flex-1 min-w-0">
            {data ? (
              <>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-semibold text-gray-900">{data.lead.name}</h2>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${stageColors[data.lead.stage] || stageColors.new}`}>{stageLabels[data.lead.stage] || data.lead.stage}</span>
                </div>
                <p className="text-sm text-gray-500 mt-0.5">{data.lead.company_name}</p>
              </>
            ) : <p className="text-sm text-gray-400">Loading...</p>}
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 ml-3 mt-0.5 shrink-0">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <svg className="animate-spin w-5 h-5 text-gray-300" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
          </div>
        ) : data ? (
          <div className="flex-1 overflow-y-auto">

            {/* Quick Actions */}
            <div className="px-5 py-4 border-b border-gray-100 bg-gray-50">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Quick Actions</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setShowComposeEmail(true)}
                  className="flex items-center justify-center gap-2 px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 transition-all shadow-sm"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
                  </svg>
                  Send Email
                </button>
                <button
                  onClick={() => setShowComposeWA(true)}
                  className="flex items-center justify-center gap-2 px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:border-green-300 hover:bg-green-50 hover:text-green-700 transition-all shadow-sm"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 9.75a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375m-13.5 3.01c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.14 1.14 0 01.778-.332 48.294 48.294 0 005.83-.498c1.585-.233 2.708-1.626 2.708-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
                  </svg>
                  WhatsApp
                </button>
              </div>
            </div>

            {/* Contact */}
            <Section title="Contact Info">
              <Row label="Email"><a href={`mailto:${data.lead.email}`} className="text-violet-600 hover:underline text-sm">{data.lead.email}</a></Row>
              <Row label="Phone"><span className="text-sm text-gray-700 font-mono">{data.lead.phone}</span></Row>
              {data.lead.job_title && <Row label="Job Title"><span className="text-sm text-gray-700">{data.lead.job_title}</span></Row>}
              <Row label="Added"><span className="text-sm text-gray-500">{rel(data.lead.created_at)}</span></Row>
            </Section>

            {/* Problem */}
            {data.lead.problem_statement && (
              <Section title="Problem Statement">
                <p className="text-sm text-gray-700 leading-relaxed">{data.lead.problem_statement}</p>
              </Section>
            )}

            {/* Persona */}
            {persona ? (
              <Section title="AI Persona Research">
                <div className="grid grid-cols-2 gap-2 mb-3">
                  <div className="bg-violet-50 rounded-lg p-2.5"><p className="text-xs text-violet-500 mb-0.5">Job Title</p><p className="text-xs font-semibold text-violet-800">{persona.jobTitle}</p></div>
                  <div className="bg-violet-50 rounded-lg p-2.5"><p className="text-xs text-violet-500 mb-0.5">Industry</p><p className="text-xs font-semibold text-violet-800">{persona.industry}</p></div>
                  <div className="bg-violet-50 rounded-lg p-2.5"><p className="text-xs text-violet-500 mb-0.5">Company Size</p><p className="text-xs font-semibold text-violet-800 capitalize">{persona.companySize}</p></div>
                  <div className={`rounded-lg p-2.5 ${persona.decisionMakerLevel === 'high' ? 'bg-green-50' : persona.decisionMakerLevel === 'medium' ? 'bg-amber-50' : 'bg-gray-50'}`}>
                    <p className="text-xs text-gray-500 mb-0.5">Decision Maker</p>
                    <p className={`text-xs font-semibold capitalize ${persona.decisionMakerLevel === 'high' ? 'text-green-700' : persona.decisionMakerLevel === 'medium' ? 'text-amber-700' : 'text-gray-600'}`}>{persona.decisionMakerLevel}</p>
                  </div>
                </div>
                {persona.personaSummary && <p className="text-xs text-gray-600 leading-relaxed mb-2">{persona.personaSummary}</p>}
                {persona.painPoints?.length > 0 && (
                  <div><p className="text-xs font-semibold text-gray-500 mb-1.5">Pain Points</p>
                    <ul className="space-y-1">{persona.painPoints.map((p: string, i: number) => (
                      <li key={i} className="flex items-start gap-1.5 text-xs text-gray-600"><span className="text-violet-400 mt-0.5">•</span>{p}</li>
                    ))}</ul>
                  </div>
                )}
              </Section>
            ) : (
              <Section title="AI Persona Research">
                <p className="text-xs text-gray-400">No persona data. Add an Anthropic API key to enable AI research.</p>
              </Section>
            )}

            {/* Email Draft */}
            <Section title={`Email ${latestDraft ? `(${latestDraft.status === 'draft' ? 'Pending Review' : latestDraft.status === 'sent' ? 'Sent' : 'Rejected'})` : 'Draft'}`}>
              {latestDraft ? (
                <div>
                  <div className="bg-gray-50 rounded-lg p-3 mb-3">
                    <p className="text-xs text-gray-500 mb-1">Subject</p>
                    <p className="text-sm font-medium text-gray-800">{latestDraft.subject}</p>
                  </div>
                  <div className="relative">
                    <p className={`text-xs text-gray-600 leading-relaxed whitespace-pre-wrap ${!expandEmail ? 'line-clamp-3' : ''}`}>{latestDraft.body}</p>
                    <button onClick={() => setExpandEmail(!expandEmail)} className="text-xs text-violet-600 font-medium mt-1 hover:underline">{expandEmail ? 'Show less' : 'Show full email'}</button>
                  </div>
                  {latestDraft.status === 'draft' && (
                    <button onClick={approveLatestDraft} disabled={actionLoading === 'approve'}
                      className="mt-3 w-full py-2 bg-green-600 text-white rounded-lg text-xs font-medium hover:bg-green-700 disabled:opacity-50 transition-colors flex items-center justify-center gap-1.5">
                      {actionLoading === 'approve' ? 'Sending...' : '✓ Approve & Send Email'}
                    </button>
                  )}
                  {latestDraft.status === 'sent' && latestDraft.sent_at && <p className="text-xs text-green-600 mt-2">Sent {rel(latestDraft.sent_at)}</p>}
                </div>
              ) : <p className="text-xs text-gray-400">No email draft yet.</p>}
            </Section>

            {/* WhatsApp */}
            <Section title="WhatsApp">
              {data.waFlow ? (
                <div className="space-y-2">
                  <Row label="Phone"><span className="text-sm font-mono text-gray-700">{data.waFlow.phone}</span></Row>
                  <Row label="Status">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${data.waFlow.status === 'responded' ? 'bg-green-50 text-green-700' : 'bg-blue-50 text-blue-700'}`}>
                      {data.waFlow.status === 'responded' ? 'Responded' : 'Intro Sent'}
                    </span>
                  </Row>
                  {data.waFlow.response && (
                    <Row label="Button Tapped">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${data.waFlow.response === 'book_demo' ? 'bg-green-50 text-green-700' : 'bg-blue-50 text-blue-700'}`}>
                        {data.waFlow.response === 'book_demo' ? 'Book a Demo' : 'Learn More'}
                      </span>
                    </Row>
                  )}
                </div>
              ) : <p className="text-xs text-gray-400">Not enrolled in WhatsApp sequence.</p>}
            </Section>

            {/* SDR */}
            {data.lead.assigned_sdr && (
              <Section title="SDR Assignment">
                <Row label="SDR"><span className="text-sm text-gray-700 font-medium">{data.lead.assigned_sdr}</span></Row>
                {data.lead.sdr_notes && <Row label="Notes"><span className="text-sm text-gray-600">{data.lead.sdr_notes}</span></Row>}
              </Section>
            )}

            {/* Conversations */}
            <Section title={`Conversations (${data.conversations.length})`}>
              {data.conversations.length === 0 ? (
                <p className="text-xs text-gray-400">No conversations yet. Use Quick Actions above to reach out.</p>
              ) : (
                <div className="space-y-2">
                  {data.conversations.map(c => {
                    const isOutbound = c.direction === 'outbound';
                    const isEmail = c.channel === 'email';
                    const isExpanded = expandedConvId === c.id;
                    const isLong = c.message.length > 120;
                    return (
                      <div key={c.id} className={`p-2.5 rounded-xl ${isOutbound ? 'bg-gray-50' : 'bg-blue-50'}`}>
                        {/* Badges row */}
                        <div className="flex items-center gap-1.5 mb-1.5">
                          <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${isEmail ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'}`}>
                            {isEmail ? 'Email' : 'WA'}
                          </span>
                          <span className={`text-[10px] font-medium ${isOutbound ? 'text-gray-400' : 'text-blue-500'}`}>
                            {isOutbound ? '↑ Outbound' : '↓ Inbound'}
                          </span>
                          <span className="text-[10px] text-gray-400 ml-auto">{rel(c.created_at)}</span>
                        </div>
                        {/* Subject */}
                        {c.subject && <p className="text-xs font-semibold text-gray-700 mb-1">{c.subject}</p>}
                        {/* Message */}
                        <p className={`text-xs text-gray-600 leading-relaxed whitespace-pre-wrap ${!isExpanded && isLong ? 'line-clamp-2' : ''}`}>
                          {c.message}
                        </p>
                        {isLong && (
                          <button
                            onClick={() => setExpandedConvId(isExpanded ? null : c.id)}
                            className="text-[11px] text-violet-600 font-medium mt-1 hover:underline"
                          >
                            {isExpanded ? 'View less' : 'View more'}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </Section>

            {/* Danger zone */}
            {data.lead.stage !== 'archived' && (
              <div className="px-5 py-4 border-t border-gray-100">
                <button onClick={archiveLead} disabled={actionLoading === 'archive'}
                  className="w-full py-2 border border-red-200 text-red-600 rounded-lg text-xs font-medium hover:bg-red-50 disabled:opacity-50 transition-colors">
                  {actionLoading === 'archive' ? 'Archiving...' : 'Archive Lead'}
                </button>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="px-5 py-4 border-b border-gray-50">
      <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">{title}</h3>
      {children}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3 mb-2 last:mb-0">
      <span className="text-xs text-gray-400 w-20 shrink-0 mt-0.5">{label}</span>
      <div className="flex-1">{children}</div>
    </div>
  );
}
