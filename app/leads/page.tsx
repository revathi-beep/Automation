'use client';
import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Lead } from '@/lib/types';
import AddLeadModal from '@/components/AddLeadModal';
import LeadDetailPanel from '@/components/LeadDetailPanel';
import { ToastContainer, useToast } from '@/components/Toast';
import CompanyResearchModal from '@/components/CompanyResearchModal';

function rel(d: string) {
  const diff = Date.now() - new Date(d).getTime(), m = Math.floor(diff / 60000), h = Math.floor(m / 60), days = Math.floor(h / 24);
  if (days > 0) return `${days}d ago`; if (h > 0) return `${h}h ago`; if (m > 0) return `${m}m ago`; return 'Just now';
}

const STAGE_STYLES: Record<string, string> = {
  new:            'bg-gray-100 text-gray-600',
  pending_review: 'bg-amber-50 text-amber-700 border border-amber-200',
  draft_rejected: 'bg-red-50 text-red-700 border border-red-200',
  email_sent:     'bg-blue-50 text-blue-700 border border-blue-200',
  replied:        'bg-green-50 text-green-700 border border-green-200',
  sdr_assigned:   'bg-violet-50 text-violet-700 border border-violet-200',
  archived:       'bg-gray-100 text-gray-400',
};
const STAGE_LABELS: Record<string, string> = {
  new: 'New', pending_review: 'Pending Review', draft_rejected: 'Needs Revision',
  email_sent: 'Email Sent', replied: 'Replied', sdr_assigned: 'SDR Assigned', archived: 'Archived',
};
const ALL_STAGES = ['all', 'new', 'pending_review', 'email_sent', 'replied', 'sdr_assigned', 'archived'];
const AVATAR_COLORS = ['bg-violet-100 text-violet-700', 'bg-green-100 text-green-700', 'bg-blue-100 text-blue-700', 'bg-orange-100 text-orange-700', 'bg-pink-100 text-pink-700'];

const PRIORITY_CONFIG = {
  high:   { label: 'High',   dot: 'bg-red-500',   cls: 'bg-red-50 text-red-600 border border-red-200' },
  medium: { label: 'Medium', dot: 'bg-amber-400',  cls: 'bg-amber-50 text-amber-600 border border-amber-200' },
  low:    { label: 'Low',    dot: 'bg-gray-400',   cls: 'bg-gray-100 text-gray-500 border border-gray-200' },
} as const;

function PriorityCell({ lead, onChange }: { lead: Lead; onChange: (p: string) => void }) {
  const [open, setOpen] = useState(false);
  const p = lead.priority ?? 'medium';
  const cfg = PRIORITY_CONFIG[p as keyof typeof PRIORITY_CONFIG] ?? PRIORITY_CONFIG.medium;

  async function set(val: string) {
    setOpen(false);
    onChange(val);
    await fetch(`/api/leads/${lead.id}/priority`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ priority: val }),
    });
  }

  return (
    <div className="relative" onClick={e => e.stopPropagation()}>
      <button
        onClick={() => setOpen(v => !v)}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold cursor-pointer ${cfg.cls}`}
      >
        <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
        {cfg.label}
      </button>
      {open && (
        <div className="absolute left-0 top-7 z-30 bg-white border border-gray-200 rounded-xl shadow-lg py-1.5 min-w-[120px]">
          {Object.entries(PRIORITY_CONFIG).map(([k, c]) => (
            <button
              key={k}
              onClick={() => set(k)}
              className={`flex items-center gap-2 w-full px-3 py-2 text-xs hover:bg-gray-50 ${p === k ? 'font-semibold text-gray-900' : 'text-gray-600'}`}
            >
              <span className={`w-2 h-2 rounded-full ${c.dot}`} />
              {c.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function LeadsPage() {
  const router = useRouter();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [companyFilter, setCompanyFilter] = useState<string | null>(null);
  const { toasts, show, dismiss } = useToast();
  const [researchCompany, setResearchCompany] = useState<string | null>(null);

  function load() {
    fetch('/api/leads').then(r => r.json()).then(d => setLeads(Array.isArray(d) ? d : [])).finally(() => setLoading(false));
  }
  useEffect(() => { load(); }, []);

  function updatePriority(id: number, p: string) {
    setLeads(prev => prev.map(l => l.id === id ? { ...l, priority: p as Lead['priority'] } : l));
  }

  const filtered = useMemo(() => leads.filter(l => {
    const q = search.toLowerCase();
    const matchSearch = !q || l.name.toLowerCase().includes(q) || l.company_name.toLowerCase().includes(q) || l.email.toLowerCase().includes(q) || l.problem_statement?.toLowerCase().includes(q);
    const matchStage = stageFilter === 'all' || l.stage === stageFilter;
    const matchPriority = priorityFilter === 'all' || (l.priority ?? 'medium') === priorityFilter;
    const matchCompany = !companyFilter || l.company_name === companyFilter;
    return matchSearch && matchStage && matchPriority && matchCompany;
  }), [leads, search, stageFilter, priorityFilter, companyFilter]);

  const stageCounts = useMemo(() => {
    const c: Record<string, number> = {};
    leads.forEach(l => { c[l.stage] = (c[l.stage] || 0) + 1; });
    return c;
  }, [leads]);

  const companyCounts = useMemo(() => {
    const c: Record<string, number> = {};
    leads.forEach(l => { c[l.company_name] = (c[l.company_name] || 0) + 1; });
    return c;
  }, [leads]);

  const hasFilters = search || stageFilter !== 'all' || priorityFilter !== 'all' || companyFilter;

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Leads</h1>
          <p className="text-gray-500 text-sm mt-1">{leads.length} total · {filtered.length} shown</p>
        </div>
        <button onClick={() => setShowModal(true)}
          className="flex items-center gap-2 bg-violet-600 text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-violet-700 transition-colors shadow-sm">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Add New Lead
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 mb-5">
        <div className="flex items-center gap-3 flex-wrap">
          {/* Search */}
          <div className="relative w-72">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name, company, problem…"
              className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 bg-white" />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            )}
          </div>

          {/* Stage filter */}
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {ALL_STAGES.map(s => (
              <button key={s} onClick={() => setStageFilter(s)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${stageFilter === s ? 'bg-violet-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
                {s === 'all' ? `All (${leads.length})` : `${STAGE_LABELS[s] ?? s}${stageCounts[s] ? ` (${stageCounts[s]})` : ''}`}
              </button>
            ))}
          </div>

          {/* Priority filter */}
          <div className="flex items-center gap-1.5 border-l border-gray-200 pl-3">
            {(['all', 'high', 'medium', 'low'] as const).map(p => (
              <button key={p} onClick={() => setPriorityFilter(p)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors capitalize ${priorityFilter === p ? 'bg-violet-600 text-white' : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
                {p !== 'all' && <span className={`w-1.5 h-1.5 rounded-full ${PRIORITY_CONFIG[p].dot}`} />}
                {p === 'all' ? 'Any Priority' : p}
              </button>
            ))}
          </div>
        </div>

        {/* Active company chip */}
        {companyFilter && (
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500">Company:</span>
            <span className="inline-flex items-center gap-1.5 bg-violet-50 border border-violet-200 text-violet-700 text-xs font-medium px-3 py-1 rounded-lg">
              {companyFilter}
              <button onClick={() => setCompanyFilter(null)} className="ml-0.5 text-violet-400 hover:text-violet-700">
                <svg fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-3 h-3"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </span>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16">
            <svg className="animate-spin w-5 h-5 text-gray-300" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-gray-400 text-sm">{hasFilters ? 'No leads match your filters.' : 'No leads yet. Click "Add New Lead" to start.'}</p>
            {hasFilters && <button onClick={() => { setSearch(''); setStageFilter('all'); setPriorityFilter('all'); setCompanyFilter(null); }} className="text-violet-600 text-sm mt-2 hover:underline">Clear filters</button>}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  {['Company', 'Lead', 'Problem Statement', 'Priority', 'Stage', 'Added'].map(h => (
                    <th key={h} className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wider px-5 py-3.5">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map(lead => {
                  const persona = lead.persona_data ? (() => { try { return JSON.parse(lead.persona_data!); } catch { return null; } })() : null;
                  const isSelected = selectedId === lead.id;
                  const companyCount = companyCounts[lead.company_name] || 1;
                  return (
                    <tr key={lead.id}
                      onClick={() => setSelectedId(isSelected ? null : lead.id)}
                      className={`cursor-pointer transition-colors ${isSelected ? 'bg-violet-50' : 'hover:bg-gray-50/80'}`}>

                      {/* Company */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1.5 group/co">
                          <button
                            onClick={e => { e.stopPropagation(); router.push(`/companies/${encodeURIComponent(lead.company_name)}`); }}
                            className="text-sm font-semibold text-gray-800 hover:text-violet-700 hover:underline text-left">
                            {lead.company_name}
                          </button>
                          {companyCount > 1 && (
                            <span className="text-xs font-semibold px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-500">
                              {companyCount}
                            </span>
                          )}
                          <button
                            onClick={e => { e.stopPropagation(); setResearchCompany(lead.company_name); }}
                            title="Research company"
                            className="opacity-0 group-hover/co:opacity-100 p-1 text-gray-400 hover:text-violet-600 hover:bg-violet-50 rounded transition-all">
                            <svg fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3.5 h-3.5">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
                            </svg>
                          </button>
                        </div>
                        {lead.industry && (
                          <p className="text-xs text-gray-400 mt-0.5">{lead.industry}</p>
                        )}
                      </td>

                      {/* Lead */}
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2.5">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${AVATAR_COLORS[lead.id % AVATAR_COLORS.length]}`}>
                            {lead.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900">{lead.name}</p>
                            <p className="text-xs text-gray-400 mt-0.5">{persona?.jobTitle || lead.job_title || lead.email}</p>
                          </div>
                        </div>
                      </td>

                      {/* Problem Statement */}
                      <td className="px-5 py-4 max-w-xs">
                        <p className="text-sm text-gray-600 line-clamp-2 leading-relaxed">
                          {lead.problem_statement || <span className="text-gray-300 italic">Not provided</span>}
                        </p>
                      </td>

                      {/* Priority */}
                      <td className="px-5 py-4">
                        <PriorityCell lead={lead} onChange={p => updatePriority(lead.id, p)} />
                      </td>

                      {/* Stage */}
                      <td className="px-5 py-4">
                        <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${STAGE_STYLES[lead.stage] ?? STAGE_STYLES.new}`}>
                          {STAGE_LABELS[lead.stage] ?? lead.stage}
                        </span>
                      </td>

                      {/* Added */}
                      <td className="px-5 py-4">
                        <span className="text-xs text-gray-400">{rel(lead.created_at)}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <AddLeadModal isOpen={showModal} onClose={() => setShowModal(false)} onSuccess={() => { load(); show('Lead saved! Email draft generated.'); }} />
      <LeadDetailPanel leadId={selectedId} onClose={() => setSelectedId(null)} onAction={() => { load(); show('Action completed.'); }} />
      <CompanyResearchModal company={researchCompany} onClose={() => setResearchCompany(null)} />
      <ToastContainer toasts={toasts} onDismiss={dismiss} />
    </div>
  );
}
