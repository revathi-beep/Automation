'use client';
import { useState, useEffect, useCallback } from 'react';

interface Lead {
  id: number; name: string; company_name: string; email: string;
  job_title: string; stage: string; persona_data: string | null;
  created_at: string;
}
interface AgentRun {
  id: number; lead_id: number | null; agent: string; status: string;
  error: string | null; created_at: string; completed_at: string | null;
  lead_name: string | null; company_name: string | null;
}
interface Draft { id: number; lead_id: number; status: string; created_at: string; }

const AGENT_META: Record<string, { label: string; icon: string; color: string }> = {
  research:      { label: 'Lead Research',    icon: '🔬', color: 'bg-blue-100 text-blue-700' },
  draft_email:   { label: 'Email Draft',      icon: '✉️',  color: 'bg-violet-100 text-violet-700' },
  suggest_reply: { label: 'Reply Suggestion', icon: '💬', color: 'bg-green-100 text-green-700' },
  optimize_node: { label: 'Flow Optimizer',   icon: '⚡',  color: 'bg-amber-100 text-amber-700' },
};

function researchStatus(personaData: string | null): 'none' | 'running' | 'done' | 'fallback' {
  if (!personaData) return 'none';
  try { const p = JSON.parse(personaData); return p._status === 'completed' ? 'done' : p._status === 'running' ? 'running' : p._status === 'fallback' ? 'fallback' : 'none'; }
  catch { return 'none'; }
}

function rel(d: string) {
  const diff = Date.now() - new Date(d).getTime(), m = Math.floor(diff / 60000), h = Math.floor(m / 60), days = Math.floor(h / 24);
  if (days > 0) return `${days}d ago`; if (h > 0) return `${h}h ago`; if (m > 0) return `${m}m ago`; return 'just now';
}

export default function AgentsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [runs, setRuns] = useState<AgentRun[]>([]);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'none' | 'done'>('all');

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(null), 3000); };

  const load = useCallback(async () => {
    const [leadsRes, runsRes, draftsRes] = await Promise.all([
      fetch('/api/leads').then(r => r.json()),
      fetch('/api/agents/runs').then(r => r.json()),
      fetch('/api/email-drafts').then(r => r.json()).catch(() => ({ drafts: [] })),
    ]);
    setLeads(Array.isArray(leadsRes) ? leadsRes : []);
    setRuns(runsRes.runs ?? []);
    setDrafts(draftsRes.drafts ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const runAgent = async (agent: 'research' | 'draft_email', leadId: number) => {
    const key = `${agent}-${leadId}`;
    setRunning(p => ({ ...p, [key]: true }));
    try {
      const res = await fetch(`/api/agents/${agent.replace('_', '-')}/${leadId}`, { method: 'POST' });
      const d = await res.json();
      if (res.ok) {
        showToast(`${AGENT_META[agent].icon} ${AGENT_META[agent].label} completed for lead #${leadId}`);
        await load();
      } else {
        showToast(`Failed: ${d.error}`);
      }
    } catch { showToast('Network error'); }
    setRunning(p => ({ ...p, [key]: false }));
  };

  const filteredLeads = leads.filter(l => {
    const matchSearch = !search || l.name.toLowerCase().includes(search.toLowerCase()) || l.company_name.toLowerCase().includes(search.toLowerCase());
    const status = researchStatus(l.persona_data);
    const matchFilter = filter === 'all' || (filter === 'none' && status === 'none') || (filter === 'done' && status === 'done');
    return matchSearch && matchFilter;
  });

  const draftsByLead = new Set(drafts.map(d => d.lead_id));
  const totalResearched = leads.filter(l => researchStatus(l.persona_data) === 'done').length;
  const totalDrafted = draftsByLead.size;
  const totalRuns = runs.length;
  const todayRuns = runs.filter(r => new Date(r.created_at).toDateString() === new Date().toDateString()).length;

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <svg className="animate-spin w-5 h-5 text-gray-300" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
    </div>
  );

  return (
    <div className="flex flex-col h-full overflow-hidden bg-gray-50">

      {/* Toast */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 bg-white text-gray-900 px-4 py-2.5 rounded-xl text-xs font-medium shadow-xl border border-gray-200 animate-in slide-in-from-right">
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="bg-white border-b border-gray-100 px-8 py-5 shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-gray-900">AI Agents</h1>
            <p className="text-xs text-gray-400 mt-0.5">Automated research, email drafting, reply suggestions, and flow optimization</p>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="flex items-center gap-1.5 px-3 py-1.5 bg-green-50 border border-green-100 rounded-lg text-xs font-medium text-green-700">
              <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"/>
              Agents active
            </span>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-4 mt-5">
          {[
            { label: 'Leads Researched', value: `${totalResearched} / ${leads.length}`, icon: '🔬', color: 'text-blue-600' },
            { label: 'Emails Drafted',   value: `${totalDrafted} / ${leads.length}`,    icon: '✉️',  color: 'text-violet-600' },
            { label: 'Total Agent Runs', value: totalRuns,                               icon: '⚡',  color: 'text-amber-600' },
            { label: 'Runs Today',       value: todayRuns,                               icon: '📅', color: 'text-green-600' },
          ].map(s => (
            <div key={s.label} className="bg-gray-50 rounded-xl px-4 py-3 border border-gray-100">
              <p className="text-lg font-bold text-gray-900">{s.icon} {s.value}</p>
              <p className="text-[10px] text-gray-500 mt-0.5 font-medium uppercase tracking-wide">{s.label}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">

        {/* Lead list */}
        <div className="flex-1 overflow-y-auto px-8 py-6">
          {/* Filters */}
          <div className="flex items-center gap-3 mb-5">
            <input
              value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search leads…"
              className="flex-1 max-w-xs px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
            {(['all','none','done'] as const).map(f => (
              <button key={f} onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${filter === f ? 'bg-gray-800 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}
              >
                {f === 'all' ? 'All Leads' : f === 'none' ? 'Not Researched' : 'Researched'}
              </button>
            ))}
            <span className="text-xs text-gray-400 ml-auto">{filteredLeads.length} leads</span>
          </div>

          {/* Lead cards */}
          <div className="space-y-3">
            {filteredLeads.map(lead => {
              const status = researchStatus(lead.persona_data);
              const hasDraft = draftsByLead.has(lead.id);
              let persona: Record<string, unknown> = {};
              try { persona = lead.persona_data ? JSON.parse(lead.persona_data) : {}; } catch { /* */ }

              return (
                <div key={lead.id} className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm">
                  <div className="flex items-start gap-4">
                    {/* Avatar */}
                    <div className="w-10 h-10 bg-violet-100 rounded-xl flex items-center justify-center shrink-0">
                      <span className="text-sm font-bold text-violet-700">
                        {lead.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0,2)}
                      </span>
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold text-gray-900">{lead.name}</p>
                        <span className="text-xs text-gray-400">·</span>
                        <p className="text-xs text-gray-500">{lead.company_name}</p>
                        {lead.job_title && <span className="text-[10px] px-1.5 py-0.5 bg-gray-100 text-gray-500 rounded-full">{lead.job_title}</span>}
                      </div>

                      {/* Research result preview */}
                      {status === 'done' && typeof persona.personaSummary === 'string' && (
                        <p className="text-xs text-gray-500 mt-1.5 line-clamp-2">{persona.personaSummary}</p>
                      )}
                      {status === 'done' && Array.isArray(persona.painPoints) && (
                        <div className="flex gap-1.5 flex-wrap mt-2">
                          {(persona.painPoints as string[]).slice(0,3).map((p, i) => (
                            <span key={i} className="text-[9px] px-1.5 py-0.5 bg-red-50 text-red-600 rounded-full font-medium">{p}</span>
                          ))}
                        </div>
                      )}
                      {status === 'done' && typeof persona.opening_hook === 'string' && (
                        <p className="text-[10px] text-blue-600 mt-1.5 italic">💡 &quot;{persona.opening_hook}&quot;</p>
                      )}
                    </div>

                    {/* Status badges + actions */}
                    <div className="flex flex-col items-end gap-2 shrink-0">
                      {/* Research status */}
                      <div className="flex items-center gap-2">
                        {status === 'none' && <span className="text-[10px] px-2 py-0.5 bg-gray-100 text-gray-500 rounded-full font-medium">Not researched</span>}
                        {status === 'running' && <span className="text-[10px] px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full font-medium animate-pulse">Researching…</span>}
                        {status === 'done' && <span className="text-[10px] px-2 py-0.5 bg-green-100 text-green-700 rounded-full font-medium">🔬 Researched</span>}
                        {status === 'fallback' && <span className="text-[10px] px-2 py-0.5 bg-amber-100 text-amber-700 rounded-full font-medium">⚠ Fallback</span>}
                        {hasDraft ? <span className="text-[10px] px-2 py-0.5 bg-violet-100 text-violet-700 rounded-full font-medium">✉ Draft ready</span>
                                  : <span className="text-[10px] px-2 py-0.5 bg-gray-100 text-gray-400 rounded-full font-medium">No draft</span>}
                      </div>

                      {/* Action buttons */}
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => runAgent('research', lead.id)}
                          disabled={running[`research-${lead.id}`]}
                          className="flex items-center gap-1 px-2.5 py-1.5 bg-blue-600 text-white rounded-lg text-[10px] font-semibold hover:bg-blue-700 disabled:opacity-60 transition-colors"
                        >
                          {running[`research-${lead.id}`]
                            ? <><svg className="animate-spin w-2.5 h-2.5" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>Researching…</>
                            : <>🔬 {status === 'done' ? 'Re-research' : 'Research'}</>
                          }
                        </button>
                        <button
                          onClick={() => runAgent('draft_email', lead.id)}
                          disabled={running[`draft_email-${lead.id}`]}
                          className="flex items-center gap-1 px-2.5 py-1.5 bg-violet-600 text-white rounded-lg text-[10px] font-semibold hover:bg-violet-700 disabled:opacity-60 transition-colors"
                        >
                          {running[`draft_email-${lead.id}`]
                            ? <><svg className="animate-spin w-2.5 h-2.5" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>Drafting…</>
                            : <>✉ Draft Email</>
                          }
                        </button>
                      </div>

                      <p className="text-[9px] text-gray-400">{rel(lead.created_at)}</p>
                    </div>
                  </div>
                </div>
              );
            })}

            {filteredLeads.length === 0 && (
              <div className="text-center py-16 text-gray-400">
                <p className="text-sm">No leads match your filter.</p>
              </div>
            )}
          </div>
        </div>

        {/* Activity log */}
        <div className="w-80 border-l border-gray-100 bg-white shrink-0 flex flex-col overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 shrink-0">
            <h2 className="text-sm font-semibold text-gray-900">Agent Activity</h2>
            <p className="text-xs text-gray-400 mt-0.5">Recent runs</p>
          </div>
          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
            {runs.slice(0, 50).map(run => {
              const meta = AGENT_META[run.agent] ?? { label: run.agent, icon: '🤖', color: 'bg-gray-100 text-gray-600' };
              return (
                <div key={run.id} className="flex items-start gap-2.5 py-2 border-b border-gray-50">
                  <div className={`text-xs px-1.5 py-0.5 rounded-full font-semibold shrink-0 mt-0.5 ${meta.color}`}>
                    {meta.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-medium text-gray-800">{meta.label}</span>
                      {run.status === 'completed' && <span className="text-[9px] text-green-600 font-bold">✓ done</span>}
                      {run.status === 'failed'    && <span className="text-[9px] text-red-500 font-bold">✗ failed</span>}
                      {run.status === 'running'   && <span className="text-[9px] text-blue-500 font-bold animate-pulse">running</span>}
                    </div>
                    {run.lead_name && (
                      <p className="text-[10px] text-gray-500 truncate">{run.lead_name} · {run.company_name}</p>
                    )}
                    {run.status === 'failed' && run.error && (
                      <p className="text-[9px] text-red-400 truncate" title={run.error}>{run.error}</p>
                    )}
                    <p className="text-[9px] text-gray-400 mt-0.5">{rel(run.created_at)}</p>
                  </div>
                </div>
              );
            })}
            {runs.length === 0 && (
              <p className="text-xs text-gray-400 text-center py-8">No agent runs yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
