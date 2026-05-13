'use client';
import { useEffect, useState } from 'react';
import { Lead } from '@/lib/types';

function rel(d: string) { const diff = Date.now() - new Date(d).getTime(), m = Math.floor(diff / 60000), h = Math.floor(m / 60), days = Math.floor(h / 24); if (days > 0) return `${days}d ago`; if (h > 0) return `${h}h ago`; return 'Recently'; }

export default function ArchivedPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [emailSent, setEmailSent] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [archiving, setArchiving] = useState<number | null>(null);

  function load() {
    fetch('/api/leads').then(r => r.json()).then(d => {
      if (!Array.isArray(d)) return;
      setLeads(d.filter((l: Lead) => l.stage === 'archived'));
      setEmailSent(d.filter((l: Lead) => l.stage === 'email_sent'));
    }).finally(() => setLoading(false));
  }
  useEffect(() => { load(); }, []);

  async function archive(lead: Lead, reason: string) {
    setArchiving(lead.id);
    await fetch(`/api/leads/${lead.id}/archive`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reason }) });
    setArchiving(null); load();
  }

  const avatarColors = ['bg-violet-100 text-violet-700', 'bg-green-100 text-green-700', 'bg-blue-100 text-blue-700', 'bg-orange-100 text-orange-700'];

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Archived Leads</h1>
        <p className="text-gray-500 text-sm mt-1">Leads with no reply (7 days) or manually archived</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><svg className="animate-spin w-5 h-5 text-gray-300" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg></div>
      ) : (
        <>
          {emailSent.length > 0 && (
            <div className="mb-8">
              <h2 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                <span className="w-2 h-2 bg-amber-400 rounded-full" />
                Email Sent — No Reply Yet ({emailSent.length})
                <span className="text-xs text-gray-400 font-normal">Archive if no reply after 7 days</span>
              </h2>
              <div className="space-y-2">
                {emailSent.map(lead => (
                  <div key={lead.id} className="bg-white rounded-lg border border-gray-100 shadow-sm px-5 py-3.5 flex items-center gap-4">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${avatarColors[lead.id % avatarColors.length]}`}>{lead.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900">{lead.name} · <span className="text-gray-500">{lead.company_name}</span></p>
                      <p className="text-xs text-gray-400">Email sent · {rel(lead.created_at)}</p>
                    </div>
                    <button onClick={() => archive(lead, 'no_reply')} disabled={archiving === lead.id} className="px-3 py-1.5 border border-gray-200 text-gray-600 rounded-lg text-xs font-medium hover:bg-gray-50 disabled:opacity-50 transition-colors">
                      {archiving === lead.id ? 'Archiving...' : 'Archive (No Reply)'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div>
            <h2 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
              <span className="w-2 h-2 bg-gray-400 rounded-full" />Archived ({leads.length})
            </h2>
            {leads.length === 0 ? (
              <div className="text-center py-10 bg-white rounded-xl border border-gray-100 shadow-sm"><p className="text-gray-400 text-sm">No archived leads.</p></div>
            ) : (
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                <table className="w-full">
                  <thead><tr className="bg-gray-50 border-b border-gray-100">{['Lead', 'Problem', 'Reason', 'Archived'].map(h => (
                    <th key={h} className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-5 py-3">{h}</th>
                  ))}</tr></thead>
                  <tbody className="divide-y divide-gray-50">
                    {leads.map(lead => (
                      <tr key={lead.id} className="opacity-70">
                        <td className="px-5 py-3.5"><p className="text-sm font-medium text-gray-700">{lead.name}</p><p className="text-xs text-gray-400">{lead.company_name}</p></td>
                        <td className="px-5 py-3.5 max-w-xs"><p className="text-xs text-gray-500 line-clamp-2">{lead.problem_statement}</p></td>
                        <td className="px-5 py-3.5"><span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded">{lead.archived_reason === 'no_reply' ? 'No reply' : 'Manual'}</span></td>
                        <td className="px-5 py-3.5"><span className="text-xs text-gray-400">{lead.archived_at ? rel(lead.archived_at) : '—'}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
