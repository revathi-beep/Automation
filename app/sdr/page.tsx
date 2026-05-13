'use client';
import { useEffect, useState } from 'react';
import { Lead } from '@/lib/types';
import SDRAssignModal from '@/components/SDRAssignModal';

function rel(d: string) { const diff = Date.now() - new Date(d).getTime(), m = Math.floor(diff / 60000), h = Math.floor(m / 60), days = Math.floor(h / 24); if (days > 0) return `${days}d ago`; if (h > 0) return `${h}h ago`; if (m > 0) return `${m}m ago`; return 'Just now'; }

export default function SDRPage() {
  const [replied, setReplied] = useState<Lead[]>([]);
  const [assigned, setAssigned] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Lead | null>(null);
  const [simulating, setSimulating] = useState<number | null>(null);

  function load() {
    fetch('/api/leads').then(r => r.json()).then(leads => {
      if (!Array.isArray(leads)) return;
      setReplied(leads.filter((l: Lead) => l.stage === 'replied'));
      setAssigned(leads.filter((l: Lead) => l.stage === 'sdr_assigned'));
    }).finally(() => setLoading(false));
  }
  useEffect(() => { load(); }, []);

  async function simulateReply(lead: Lead) {
    setSimulating(lead.id);
    await fetch(`/api/leads/${lead.id}/reply`, { method: 'POST' });
    setSimulating(null); load();
  }

  const avatarColors = ['bg-violet-100 text-violet-700', 'bg-green-100 text-green-700', 'bg-blue-100 text-blue-700', 'bg-orange-100 text-orange-700'];

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">SDR / Replies</h1>
        <p className="text-gray-500 text-sm mt-1">Leads that replied to email — assign to SDR team members</p>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><svg className="animate-spin w-5 h-5 text-gray-300" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg></div>
      ) : (
        <>
          <div className="mb-8">
            <h2 className="text-base font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <span className="w-2 h-2 bg-green-500 rounded-full" />
              Awaiting SDR Assignment
              {replied.length > 0 && <span className="bg-green-100 text-green-700 text-xs font-bold px-2 py-0.5 rounded-full">{replied.length}</span>}
            </h2>
            {replied.length === 0 ? (
              <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-8 text-center">
                <p className="text-gray-400 text-sm">No replied leads yet.</p>
                <p className="text-gray-300 text-xs mt-1">When a lead replies to the email, they appear here for SDR assignment.</p>
                {/* Simulate section for testing */}
                <div className="mt-6 border-t border-gray-100 pt-4">
                  <p className="text-xs text-gray-400 mb-2">Testing: simulate reply for an email_sent lead</p>
                  <SimulateReplySection onSimulate={simulateReply} simulating={simulating} />
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {replied.map(lead => (
                  <div key={lead.id} className="bg-white rounded-xl border border-green-100 shadow-sm p-5 flex items-start gap-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${avatarColors[lead.id % avatarColors.length]}`}>
                      {lead.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-semibold text-gray-900 text-sm">{lead.name}</p>
                        <span className="text-gray-400 text-xs">·</span>
                        <p className="text-gray-600 text-sm">{lead.company_name}</p>
                        <span className="text-xs bg-green-50 text-green-700 px-2 py-0.5 rounded-full border border-green-200 ml-auto">Replied</span>
                      </div>
                      <p className="text-xs text-gray-500 mb-2">{lead.email} · Replied {lead.replied_at ? rel(lead.replied_at) : 'recently'}</p>
                      <p className="text-xs text-gray-600 line-clamp-2">{lead.problem_statement}</p>
                      {lead.industry && <p className="text-xs text-violet-600 mt-1">{lead.job_title} · {lead.industry}</p>}
                    </div>
                    <button onClick={() => setSelected(lead)} className="px-4 py-2 bg-violet-600 text-white rounded-lg text-xs font-medium hover:bg-violet-700 transition-colors shrink-0">
                      Assign SDR
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {assigned.length > 0 && (
            <div>
              <h2 className="text-base font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <span className="w-2 h-2 bg-violet-500 rounded-full" />SDR Assigned
                <span className="bg-violet-100 text-violet-700 text-xs font-bold px-2 py-0.5 rounded-full">{assigned.length}</span>
              </h2>
              <div className="space-y-3">
                {assigned.map(lead => (
                  <div key={lead.id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 flex items-start gap-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${avatarColors[lead.id % avatarColors.length]}`}>
                      {lead.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-semibold text-gray-900 text-sm">{lead.name}</p>
                        <span className="text-gray-400">·</span>
                        <p className="text-gray-600 text-sm">{lead.company_name}</p>
                      </div>
                      <p className="text-xs text-gray-500 mb-1">{lead.email}</p>
                      <div className="flex items-center gap-2">
                        <span className="text-xs bg-violet-50 text-violet-700 px-2 py-0.5 rounded-full border border-violet-200">SDR: {lead.assigned_sdr}</span>
                        {lead.sdr_notes && <span className="text-xs text-gray-500">{lead.sdr_notes}</span>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
      <SDRAssignModal lead={selected} isOpen={selected !== null} onClose={() => setSelected(null)} onSuccess={() => { setSelected(null); load(); }} />
    </div>
  );
}

function SimulateReplySection({ onSimulate, simulating }: { onSimulate: (l: Lead) => void; simulating: number | null }) {
  const [emailSentLeads, setEmailSentLeads] = useState<Lead[]>([]);
  useEffect(() => { fetch('/api/leads').then(r => r.json()).then(d => setEmailSentLeads(Array.isArray(d) ? d.filter((l: Lead) => l.stage === 'email_sent') : [])); }, [simulating]);
  if (emailSentLeads.length === 0) return <p className="text-xs text-gray-300">No email_sent leads to simulate reply for</p>;
  return (
    <div className="space-y-2">
      {emailSentLeads.map(l => (
        <div key={l.id} className="flex items-center justify-between text-xs">
          <span className="text-gray-500">{l.name} · {l.company_name}</span>
          <button onClick={() => onSimulate(l)} disabled={simulating === l.id} className="px-3 py-1 bg-gray-100 text-gray-600 rounded hover:bg-gray-200 disabled:opacity-50 transition-colors">
            {simulating === l.id ? 'Simulating...' : 'Simulate Reply'}
          </button>
        </div>
      ))}
    </div>
  );
}
