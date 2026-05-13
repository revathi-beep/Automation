'use client';
import { useEffect, useState } from 'react';
import { EmailDraft } from '@/lib/types';
import EmailReviewModal from '@/components/EmailReviewModal';

type Tab = 'draft' | 'sent' | 'rejected';
const tabs: Tab[] = ['draft', 'sent', 'rejected'];
const tabLabels: Record<Tab, string> = { draft: 'Pending Review', sent: 'Sent', rejected: 'Rejected' };

export default function EmailDraftsPage() {
  const [tab, setTab] = useState<Tab>('draft');
  const [drafts, setDrafts] = useState<EmailDraft[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<EmailDraft | null>(null);
  const [actionId, setActionId] = useState<number | null>(null);
  const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set());

  function toggleExpand(id: number) {
    setExpandedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function load(t: Tab) { setLoading(true); fetch(`/api/email-drafts?status=${t}`).then(r => r.json()).then(d => setDrafts(Array.isArray(d) ? d : [])).finally(() => setLoading(false)); }
  useEffect(() => { load(tab); }, [tab]);

  async function quickApprove(d: EmailDraft) {
    setActionId(d.id);
    await fetch(`/api/email-drafts/${d.id}/approve`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subject: d.subject, body: d.body }) });
    setActionId(null); load(tab);
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Email Drafts</h1>
        <p className="text-gray-500 text-sm mt-1">AI-generated personalised emails awaiting human review</p>
      </div>

      <div className="flex gap-1 mb-6 bg-gray-100 p-1 rounded-xl w-fit">
        {tabs.map(t => (
          <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${tab === t ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>{tabLabels[t]}</button>
        ))}
      </div>

      {loading ? <div className="flex justify-center py-16"><svg className="animate-spin w-5 h-5 text-gray-300" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg></div>
      : drafts.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl border border-gray-100 shadow-sm">
          <p className="text-gray-400 text-sm">No {tabLabels[tab].toLowerCase()} emails</p>
          {tab === 'draft' && <p className="text-gray-300 text-xs mt-1">Add a lead to generate AI email drafts</p>}
        </div>
      ) : (
        <div className="space-y-4">
          {drafts.map(d => (
            <div key={d.id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="font-semibold text-gray-900 text-sm">{d.lead_name}</span>
                    <span className="text-gray-400">·</span>
                    <span className="text-gray-600 text-sm">{d.lead_company}</span>
                    {d.revision_count > 0 && <span className="text-xs bg-amber-50 text-amber-600 px-2 py-0.5 rounded-full border border-amber-200">Revision #{d.revision_count}</span>}
                  </div>
                  <p className="text-xs text-gray-400">To: {d.lead_email}</p>
                </div>
                <span className="text-xs bg-violet-50 text-violet-600 px-2 py-1 rounded-full font-medium shrink-0">AI Personalised</span>
              </div>

              <div className="bg-violet-50 rounded-lg px-4 py-2.5 mb-3">
                <p className="text-xs font-semibold text-violet-600 mb-1">Problem Statement</p>
                <p className="text-xs text-violet-800 line-clamp-2">{d.lead_problem}</p>
              </div>

              <div className="bg-gray-50 rounded-lg px-4 py-2.5 mb-3">
                <p className="text-xs font-semibold text-gray-500 mb-1">Subject</p>
                <p className="text-sm font-medium text-gray-900">{d.subject}</p>
              </div>

              {d.revision_notes && (
                <div className="bg-amber-50 rounded-lg px-4 py-2.5 mb-3 border border-amber-100">
                  <p className="text-xs font-semibold text-amber-600 mb-1">Revision Notes</p>
                  <p className="text-xs text-amber-800">{d.revision_notes}</p>
                </div>
              )}

              <div className="mb-4">
                <p className={`text-sm text-gray-600 leading-relaxed whitespace-pre-wrap ${!expandedIds.has(d.id) ? 'line-clamp-3' : ''}`}>{d.body}</p>
                {d.body.length > 180 && (
                  <button onClick={() => toggleExpand(d.id)} className="text-xs text-violet-600 font-medium mt-1 hover:underline">
                    {expandedIds.has(d.id) ? 'View less' : 'View more'}
                  </button>
                )}
              </div>

              {tab === 'draft' && (
                <div className="flex items-center gap-2 pt-3 border-t border-gray-50">
                  <button onClick={() => setSelected(d)} className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-300 text-gray-700 rounded-lg text-xs font-medium hover:bg-gray-50 transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3.5 h-3.5"><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" /></svg>
                    Review & Edit
                  </button>
                  <button onClick={() => quickApprove(d)} disabled={actionId === d.id} className="ml-auto flex items-center gap-1.5 px-4 py-1.5 bg-green-600 text-white rounded-lg text-xs font-medium hover:bg-green-700 disabled:opacity-50 transition-colors">
                    {actionId === d.id ? 'Sending...' : 'Approve & Send'}
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <EmailReviewModal draft={selected} isOpen={selected !== null} onClose={() => setSelected(null)} onAction={() => load(tab)} />
    </div>
  );
}
