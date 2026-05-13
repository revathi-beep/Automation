'use client';
import { useState, useEffect, useCallback } from 'react';

interface CRMDeal {
  id: number;
  company_name: string;
  contact_name: string;
  job_title: string;
  email: string;
  phone: string;
  problem_statement: string;
  stage: string;
  company_research: string | null;
  person_research: string | null;
  notes: string;
  created_at: string;
  updated_at: string;
}

interface CompanyResearch {
  overview?: string; founded?: string; industry?: string; manufacturingModel?: string;
  companySize?: string; headquarters?: string; keyProducts?: string; recentNews?: string;
}

interface PersonResearch {
  background?: string; roleDescription?: string; seniorityLevel?: string;
  painPoints?: string[]; motivations?: string; engagementTips?: string; buyingInfluence?: string;
}

const STAGES = [
  { key: 'tofu',        label: 'TOFU',        desc: 'Top of Funnel',       hex: '#9ca3af', dot: 'bg-gray-400',   dropBg: 'bg-gray-50',    dropBorder: 'border-gray-300'   },
  { key: 'mql',         label: 'MQL',         desc: 'Marketing Qualified', hex: '#60a5fa', dot: 'bg-blue-400',   dropBg: 'bg-blue-50',    dropBorder: 'border-blue-400'   },
  { key: 'sql',         label: 'SQL',         desc: 'Sales Qualified',     hex: '#818cf8', dot: 'bg-indigo-400', dropBg: 'bg-indigo-50',  dropBorder: 'border-indigo-400' },
  { key: 'pilot',       label: 'Pilot',       desc: 'Trial / Pilot',       hex: '#fbbf24', dot: 'bg-amber-400',  dropBg: 'bg-amber-50',   dropBorder: 'border-amber-400'  },
  { key: 'opportunity', label: 'Opportunity', desc: 'Active Opportunity',  hex: '#fb923c', dot: 'bg-orange-400', dropBg: 'bg-orange-50',  dropBorder: 'border-orange-400' },
  { key: 'client',      label: 'Client',      desc: 'Closed Won',          hex: '#4ade80', dot: 'bg-green-400',  dropBg: 'bg-green-50',   dropBorder: 'border-green-400'  },
];

const AVATAR = ['bg-violet-100 text-violet-700','bg-blue-100 text-blue-700','bg-green-100 text-green-700','bg-amber-100 text-amber-700','bg-pink-100 text-pink-700','bg-teal-100 text-teal-700'];
const initials = (s: string) => s.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
function rel(d: string) {
  const diff = Date.now() - new Date(d).getTime(), m = Math.floor(diff / 60000), h = Math.floor(m / 60), days = Math.floor(h / 24);
  if (days > 0) return `${days}d ago`; if (h > 0) return `${h}h ago`; if (m > 0) return `${m}m ago`; return 'Just now';
}

const BLANK = { company_name: '', contact_name: '', job_title: '', email: '', phone: '', problem_statement: '', stage: 'tofu', notes: '' };

export default function CRMPage() {
  const [deals, setDeals] = useState<CRMDeal[]>([]);
  const [loading, setLoading] = useState(true);
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState<string | null>(null);
  const [selected, setSelected] = useState<CRMDeal | null>(null);

  // Add modal
  const [showAdd, setShowAdd] = useState(false);
  const [addForm, setAddForm] = useState({ ...BLANK });
  const [addSaving, setAddSaving] = useState(false);

  // Detail panel
  const [editMode, setEditMode] = useState(false);
  const [editForm, setEditForm] = useState({ ...BLANK });
  const [editSaving, setEditSaving] = useState(false);
  const [companyRes, setCompanyRes] = useState<CompanyResearch | null>(null);
  const [personRes, setPersonRes] = useState<PersonResearch | null>(null);
  const [researchingCo, setResearchingCo] = useState(false);
  const [researchingPerson, setResearchingPerson] = useState(false);

  function load() {
    fetch('/api/crm').then(r => r.json()).then(d => setDeals(Array.isArray(d) ? d : [])).finally(() => setLoading(false));
  }
  useEffect(() => { load(); }, []);

  // Sync detail panel when selected changes
  useEffect(() => {
    if (!selected) return;
    setCompanyRes(selected.company_research ? JSON.parse(selected.company_research) : null);
    setPersonRes(selected.person_research ? JSON.parse(selected.person_research) : null);
    setEditForm({ company_name: selected.company_name, contact_name: selected.contact_name, job_title: selected.job_title, email: selected.email, phone: selected.phone, problem_statement: selected.problem_statement, stage: selected.stage, notes: selected.notes });
    setEditMode(false);
  }, [selected?.id]);

  // ── Drag and drop ──
  function onDragStart(e: React.DragEvent, deal: CRMDeal) {
    e.dataTransfer.setData('dealId', String(deal.id));
    e.dataTransfer.setData('fromStage', deal.stage);
    e.dataTransfer.effectAllowed = 'move';
    setDraggingId(deal.id);
  }
  function onDragOver(e: React.DragEvent, stage: string) {
    e.preventDefault(); e.dataTransfer.dropEffect = 'move'; setDragOver(stage);
  }
  function onDrop(e: React.DragEvent, toStage: string) {
    e.preventDefault();
    const dealId = parseInt(e.dataTransfer.getData('dealId'));
    const fromStage = e.dataTransfer.getData('fromStage');
    if (dealId && fromStage !== toStage) moveToStage(dealId, toStage);
    setDraggingId(null); setDragOver(null);
  }
  function onDragLeave(e: React.DragEvent, stage: string) {
    if (!e.currentTarget.contains(e.relatedTarget as Node))
      setDragOver(prev => prev === stage ? null : prev);
  }

  async function moveToStage(dealId: number, toStage: string) {
    setDeals(prev => prev.map(d => d.id === dealId ? { ...d, stage: toStage } : d));
    if (selected?.id === dealId) setSelected(prev => prev ? { ...prev, stage: toStage } : null);
    await fetch(`/api/crm/${dealId}/stage`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stage: toStage }),
    }).catch(() => load());
  }

  // ── Add deal ──
  async function addDeal() {
    if (!addForm.company_name.trim() || !addForm.contact_name.trim()) return;
    setAddSaving(true);
    const res = await fetch('/api/crm', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(addForm) });
    const deal = await res.json();
    setDeals(prev => [deal, ...prev]);
    setShowAdd(false); setAddForm({ ...BLANK }); setAddSaving(false);
  }

  // ── Save edit ──
  async function saveDeal() {
    if (!selected) return;
    setEditSaving(true);
    await fetch(`/api/crm/${selected.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(editForm) });
    const updated = { ...selected, ...editForm };
    setDeals(prev => prev.map(d => d.id === selected.id ? updated : d));
    setSelected(updated); setEditMode(false); setEditSaving(false);
  }

  // ── Delete ──
  async function deleteDeal() {
    if (!selected || !confirm(`Delete ${selected.company_name}?`)) return;
    await fetch(`/api/crm/${selected.id}`, { method: 'DELETE' });
    setDeals(prev => prev.filter(d => d.id !== selected.id));
    setSelected(null);
  }

  // ── AI Research ──
  async function doResearch(type: 'company' | 'person') {
    if (!selected) return;
    if (type === 'company') setResearchingCo(true); else setResearchingPerson(true);
    try {
      const res = await fetch(`/api/crm/${selected.id}/research`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type }),
      });
      const data = await res.json();
      if (data.research) {
        if (type === 'company') {
          setCompanyRes(data.research);
          const upd = { ...selected, company_research: JSON.stringify(data.research) };
          setDeals(prev => prev.map(d => d.id === selected.id ? upd : d)); setSelected(upd);
        } else {
          setPersonRes(data.research);
          const upd = { ...selected, person_research: JSON.stringify(data.research) };
          setDeals(prev => prev.map(d => d.id === selected.id ? upd : d)); setSelected(upd);
        }
      }
    } finally {
      if (type === 'company') setResearchingCo(false); else setResearchingPerson(false);
    }
  }

  const byStage = useCallback((s: string) => deals.filter(d => d.stage === s), [deals]);
  const stageCfg = (key: string) => STAGES.find(s => s.key === key);

  if (loading) return <div className="flex items-center justify-center h-screen text-gray-400 text-sm">Loading CRM…</div>;

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">

      {/* ── Kanban board ── */}
      <div className={`flex flex-col flex-1 overflow-hidden transition-all duration-300 ${selected ? 'mr-[460px]' : ''}`}>

        {/* Header */}
        <div className="shrink-0 flex items-center justify-between px-8 py-4 bg-white border-b border-gray-100 shadow-sm">
          <div>
            <h1 className="text-xl font-bold text-gray-900">CRM Pipeline</h1>
            <p className="text-xs text-gray-500 mt-0.5">
              {deals.length} deal{deals.length !== 1 ? 's' : ''} · {STAGES.map(s => byStage(s.key).length > 0 ? `${s.label}: ${byStage(s.key).length}` : null).filter(Boolean).join(' · ')}
            </p>
          </div>
          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-2 bg-violet-600 text-white px-4 py-2.5 rounded-lg text-sm font-semibold hover:bg-violet-700 transition-colors shadow-sm"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>
            Add Deal
          </button>
        </div>

        {/* Columns */}
        <div className="flex-1 overflow-x-auto overflow-y-hidden">
          <div className="flex gap-3 px-6 py-5 h-full" style={{ minWidth: `${STAGES.length * 276 + 60}px` }}>
            {STAGES.map(stage => {
              const cards = byStage(stage.key);
              const isOver = dragOver === stage.key;
              return (
                <div
                  key={stage.key}
                  className={`flex flex-col rounded-2xl border-2 transition-all duration-150 w-64 shrink-0
                    ${isOver ? `${stage.dropBg} ${stage.dropBorder} border-dashed scale-[1.01]` : 'border-transparent bg-white/70'}
                  `}
                  onDragOver={e => onDragOver(e, stage.key)}
                  onDrop={e => onDrop(e, stage.key)}
                  onDragLeave={e => onDragLeave(e, stage.key)}
                >
                  {/* Column header */}
                  <div className="shrink-0 px-4 pt-4 pb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className={`w-2.5 h-2.5 rounded-full ${stage.dot}`} />
                      <div>
                        <span className="text-sm font-bold text-gray-800">{stage.label}</span>
                        <p className="text-[10px] text-gray-400 leading-none mt-0.5">{stage.desc}</p>
                      </div>
                    </div>
                    <span className="text-xs font-bold text-gray-400 bg-gray-100 rounded-full px-2 py-0.5 min-w-[22px] text-center">{cards.length}</span>
                  </div>

                  {/* Cards */}
                  <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-2">
                    {cards.map(deal => {
                      const isDragging = draggingId === deal.id;
                      const isSelected = selected?.id === deal.id;
                      const sc = stageCfg(deal.stage);
                      return (
                        <div
                          key={deal.id}
                          draggable
                          onDragStart={e => onDragStart(e, deal)}
                          onDragEnd={() => setDraggingId(null)}
                          onClick={() => setSelected(isSelected ? null : deal)}
                          className={`bg-white rounded-xl border cursor-pointer transition-all duration-150 overflow-hidden select-none
                            ${isDragging ? 'opacity-40 rotate-1 scale-95 shadow-lg' : 'hover:shadow-md hover:-translate-y-0.5'}
                            ${isSelected ? 'ring-2 ring-violet-500 border-transparent shadow-md' : 'border-gray-200 shadow-sm'}
                          `}
                          style={{ borderLeft: `3px solid ${sc?.hex || '#9ca3af'}` }}
                        >
                          <div className="p-3.5">
                            {/* Company + avatar */}
                            <div className="flex items-start gap-2.5 mb-2.5">
                              <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${AVATAR[deal.id % AVATAR.length]}`}>
                                {initials(deal.company_name)}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-bold text-gray-900 truncate leading-tight">{deal.company_name}</p>
                                <p className="text-[11px] text-gray-500 truncate mt-0.5">{deal.contact_name}{deal.job_title ? ` · ${deal.job_title}` : ''}</p>
                              </div>
                            </div>
                            {deal.problem_statement && (
                              <p className="text-[11px] text-gray-400 line-clamp-2 leading-snug mb-2.5">{deal.problem_statement}</p>
                            )}
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] text-gray-300">{rel(deal.created_at)}</span>
                              <div className="flex gap-1">
                                {deal.company_research && <span className="text-[9px] bg-blue-50 text-blue-500 px-1.5 py-0.5 rounded font-semibold">Co</span>}
                                {deal.person_research && <span className="text-[9px] bg-violet-50 text-violet-500 px-1.5 py-0.5 rounded font-semibold">Per</span>}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    {cards.length === 0 && !isOver && (
                      <div className="flex items-center justify-center h-16 border border-dashed border-gray-200 rounded-xl text-[11px] text-gray-300">
                        Drop here
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Detail Panel ── */}
      {selected && (
        <div className="fixed right-0 top-0 bottom-0 w-[460px] bg-white border-l border-gray-200 shadow-2xl flex flex-col z-20">

          {/* Panel header */}
          <div className="shrink-0 flex items-center gap-3 px-5 py-4 border-b border-gray-100">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center text-sm font-bold shrink-0 ${AVATAR[selected.id % AVATAR.length]}`}>
              {initials(selected.company_name)}
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="font-bold text-gray-900 truncate text-base leading-tight">{selected.company_name}</h2>
              <div className="flex items-center gap-1.5 mt-0.5">
                <div className={`w-1.5 h-1.5 rounded-full ${stageCfg(selected.stage)?.dot}`} />
                <span className="text-xs text-gray-500">{stageCfg(selected.stage)?.label} · {stageCfg(selected.stage)?.desc}</span>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {!editMode && (
                <button onClick={() => setEditMode(true)} title="Edit" className="p-1.5 text-gray-400 hover:text-violet-600 hover:bg-violet-50 rounded-lg transition-colors">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" /></svg>
                </button>
              )}
              <button onClick={deleteDeal} title="Delete" className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>
              </button>
              <button onClick={() => { setSelected(null); setEditMode(false); }} className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
          </div>

          {/* Scrollable body */}
          <div className="flex-1 overflow-y-auto px-5 py-5 space-y-5">

            {editMode ? (
              /* ── Edit form ── */
              <div className="space-y-3">
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Edit Deal</p>
                {([
                  { label: 'Company Name *', key: 'company_name', type: 'text' },
                  { label: 'Contact Name *', key: 'contact_name', type: 'text' },
                  { label: 'Job Title',       key: 'job_title',    type: 'text' },
                  { label: 'Email',           key: 'email',        type: 'email' },
                  { label: 'Phone',           key: 'phone',        type: 'tel' },
                ] as { label: string; key: keyof typeof editForm; type: string }[]).map(f => (
                  <div key={f.key}>
                    <label className="block text-xs text-gray-500 mb-1">{f.label}</label>
                    <input
                      type={f.type}
                      value={editForm[f.key] as string}
                      onChange={e => setEditForm(p => ({ ...p, [f.key]: e.target.value }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                    />
                  </div>
                ))}
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Problem Statement</label>
                  <textarea
                    rows={3}
                    value={editForm.problem_statement}
                    onChange={e => setEditForm(p => ({ ...p, problem_statement: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Stage</label>
                  <select
                    value={editForm.stage}
                    onChange={e => setEditForm(p => ({ ...p, stage: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 bg-white"
                  >
                    {STAGES.map(s => <option key={s.key} value={s.key}>{s.label} — {s.desc}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-500 mb-1">Notes</label>
                  <textarea rows={2} value={editForm.notes} onChange={e => setEditForm(p => ({ ...p, notes: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none"
                    placeholder="Internal notes…"
                  />
                </div>
                <div className="flex gap-2 pt-1">
                  <button onClick={() => setEditMode(false)} className="flex-1 px-3 py-2.5 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50">Cancel</button>
                  <button onClick={saveDeal} disabled={editSaving} className="flex-1 px-3 py-2.5 bg-violet-600 text-white rounded-lg text-sm font-semibold hover:bg-violet-700 disabled:opacity-50">
                    {editSaving ? 'Saving…' : 'Save Changes'}
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* ── Contact Info ── */}
                <div className="bg-gray-50 rounded-2xl p-4 space-y-3">
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Contact Information</p>
                  {[
                    {
                      icon: 'M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z',
                      value: selected.contact_name, sub: selected.job_title || 'No job title',
                    },
                    {
                      icon: 'M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75',
                      value: selected.email || '—', sub: 'Email address', href: selected.email ? `mailto:${selected.email}` : undefined,
                    },
                    {
                      icon: 'M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z',
                      value: selected.phone || '—', sub: 'Phone number', href: selected.phone ? `tel:${selected.phone}` : undefined,
                    },
                  ].map((item, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-white border border-gray-200 rounded-lg flex items-center justify-center shrink-0">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4 text-gray-500">
                          <path strokeLinecap="round" strokeLinejoin="round" d={item.icon} />
                        </svg>
                      </div>
                      <div className="min-w-0">
                        {item.href ? (
                          <a href={item.href} className="text-sm font-semibold text-violet-600 hover:underline truncate block leading-tight">{item.value}</a>
                        ) : (
                          <p className="text-sm font-semibold text-gray-900 truncate leading-tight">{item.value}</p>
                        )}
                        <p className="text-[10px] text-gray-400">{item.sub}</p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* ── Problem Statement ── */}
                {selected.problem_statement && (
                  <div>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Problem / Need</p>
                    <div className="bg-amber-50 border border-amber-100 rounded-xl px-4 py-3">
                      <p className="text-sm text-gray-700 leading-relaxed">{selected.problem_statement}</p>
                    </div>
                  </div>
                )}

                {/* ── Notes ── */}
                {selected.notes && (
                  <div>
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Notes</p>
                    <p className="text-sm text-gray-600 leading-relaxed bg-gray-50 rounded-xl px-4 py-3">{selected.notes}</p>
                  </div>
                )}

                {/* ── Move stage ── */}
                <div>
                  <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2.5">Move to Stage</p>
                  <div className="flex flex-wrap gap-1.5">
                    {STAGES.map(s => (
                      <button
                        key={s.key}
                        onClick={() => moveToStage(selected.id, s.key)}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${selected.stage === s.key ? 'text-white border-transparent shadow-sm' : 'border-gray-200 text-gray-500 hover:border-gray-300 hover:bg-gray-50'}`}
                        style={selected.stage === s.key ? { background: s.hex, borderColor: s.hex } : {}}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* ── AI Company Research ── */}
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">AI Company Research</p>
                    <button
                      onClick={() => doResearch('company')}
                      disabled={researchingCo}
                      className="flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 disabled:opacity-50 px-2.5 py-1 bg-blue-50 hover:bg-blue-100 rounded-full transition-colors"
                    >
                      {researchingCo
                        ? <svg className="animate-spin w-3 h-3" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
                        : <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3 h-3"><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" /></svg>
                      }
                      {researchingCo ? 'Researching…' : companyRes ? 'Re-research' : 'Research'}
                    </button>
                  </div>
                  {companyRes ? (
                    <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 space-y-3">
                      {companyRes.overview && <p className="text-xs text-gray-700 leading-relaxed">{companyRes.overview}</p>}
                      <div className="grid grid-cols-2 gap-2">
                        {([
                          { k: 'founded',          l: 'Founded'   },
                          { k: 'industry',         l: 'Industry'  },
                          { k: 'manufacturingModel', l: 'Model'   },
                          { k: 'companySize',      l: 'Size'      },
                          { k: 'headquarters',     l: 'HQ'        },
                          { k: 'keyProducts',      l: 'Products'  },
                        ] as { k: keyof CompanyResearch; l: string }[]).filter(f => companyRes[f.k]).map(f => (
                          <div key={f.k} className="bg-white rounded-xl px-3 py-2 border border-blue-100">
                            <p className="text-[9px] text-blue-400 font-bold uppercase tracking-wider">{f.l}</p>
                            <p className="text-xs text-gray-800 mt-0.5 font-medium leading-snug">{companyRes[f.k]}</p>
                          </div>
                        ))}
                      </div>
                      {companyRes.recentNews && companyRes.recentNews !== 'Unknown' && (
                        <div className="bg-white rounded-xl px-3 py-2 border border-blue-100">
                          <p className="text-[9px] text-blue-400 font-bold uppercase tracking-wider">Recent News</p>
                          <p className="text-xs text-gray-700 mt-0.5 leading-snug">{companyRes.recentNews}</p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="border border-dashed border-gray-200 rounded-2xl p-5 text-center">
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-7 h-7 text-gray-300 mx-auto mb-2">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21" />
                      </svg>
                      <p className="text-xs text-gray-400">Get AI insights about <span className="font-semibold">{selected.company_name}</span></p>
                    </div>
                  )}
                </div>

                {/* ── AI Person Research ── */}
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">AI Person Research</p>
                    <button
                      onClick={() => doResearch('person')}
                      disabled={researchingPerson}
                      className="flex items-center gap-1.5 text-xs font-semibold text-violet-600 hover:text-violet-700 disabled:opacity-50 px-2.5 py-1 bg-violet-50 hover:bg-violet-100 rounded-full transition-colors"
                    >
                      {researchingPerson
                        ? <svg className="animate-spin w-3 h-3" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
                        : <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3 h-3"><path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" /></svg>
                      }
                      {researchingPerson ? 'Researching…' : personRes ? 'Re-research' : 'Research'}
                    </button>
                  </div>
                  {personRes ? (
                    <div className="bg-violet-50 border border-violet-100 rounded-2xl p-4 space-y-2">
                      {personRes.background && <p className="text-xs text-gray-700 leading-relaxed">{personRes.background}</p>}
                      {([
                        { k: 'roleDescription', l: 'Role' },
                        { k: 'seniorityLevel',  l: 'Seniority / Influence' },
                        { k: 'motivations',     l: 'Motivations' },
                        { k: 'engagementTips',  l: 'How to Engage' },
                        { k: 'buyingInfluence', l: 'Buying Influence' },
                      ] as { k: keyof PersonResearch; l: string }[]).filter(f => personRes[f.k]).map(f => (
                        <div key={f.k} className="bg-white rounded-xl px-3 py-2 border border-violet-100">
                          <p className="text-[9px] text-violet-400 font-bold uppercase tracking-wider">{f.l}</p>
                          <p className="text-xs text-gray-800 mt-0.5 leading-snug">{personRes[f.k] as string}</p>
                        </div>
                      ))}
                      {personRes.painPoints && personRes.painPoints.length > 0 && (
                        <div className="bg-white rounded-xl px-3 py-2 border border-violet-100">
                          <p className="text-[9px] text-violet-400 font-bold uppercase tracking-wider mb-1.5">Pain Points</p>
                          <ul className="space-y-1">
                            {personRes.painPoints.map((pt, i) => (
                              <li key={i} className="flex items-start gap-1.5 text-xs text-gray-700 leading-snug">
                                <span className="text-violet-400 shrink-0 mt-0.5">•</span>{pt}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="border border-dashed border-gray-200 rounded-2xl p-5 text-center">
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-7 h-7 text-gray-300 mx-auto mb-2">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
                      </svg>
                      <p className="text-xs text-gray-400">Get AI insights about <span className="font-semibold">{selected.contact_name}</span></p>
                    </div>
                  )}
                </div>

              </>
            )}
          </div>
        </div>
      )}

      {/* ── Add Deal Modal ── */}
      {showAdd && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
              <h2 className="text-sm font-bold text-gray-900">Add New Deal</h2>
              <button onClick={() => setShowAdd(false)} className="text-gray-400 hover:text-gray-600">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              {([
                { label: 'Company Name *', key: 'company_name', type: 'text',  placeholder: 'e.g. Acme Manufacturing' },
                { label: 'Contact Name *', key: 'contact_name', type: 'text',  placeholder: 'e.g. John Smith' },
                { label: 'Job Title',      key: 'job_title',    type: 'text',  placeholder: 'e.g. VP of Operations' },
                { label: 'Email',          key: 'email',        type: 'email', placeholder: 'john@acme.com' },
                { label: 'Phone',          key: 'phone',        type: 'tel',   placeholder: '+1 (555) 000-0000' },
              ] as { label: string; key: keyof typeof addForm; type: string; placeholder: string }[]).map(f => (
                <div key={f.key}>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">{f.label}</label>
                  <input
                    type={f.type}
                    placeholder={f.placeholder}
                    value={addForm[f.key] as string}
                    onChange={e => setAddForm(p => ({ ...p, [f.key]: e.target.value }))}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />
                </div>
              ))}
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Problem / Need</label>
                <textarea
                  placeholder="What challenge are they facing?"
                  value={addForm.problem_statement}
                  onChange={e => setAddForm(p => ({ ...p, problem_statement: e.target.value }))}
                  rows={3}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Starting Stage</label>
                <div className="grid grid-cols-3 gap-2">
                  {STAGES.map(s => (
                    <button
                      key={s.key}
                      type="button"
                      onClick={() => setAddForm(p => ({ ...p, stage: s.key }))}
                      className={`rounded-xl border p-2.5 text-left transition-colors ${addForm.stage === s.key ? 'border-violet-500 bg-violet-50' : 'border-gray-200 hover:bg-gray-50'}`}
                    >
                      <div className={`w-2 h-2 rounded-full ${s.dot} mb-1.5`} />
                      <p className={`text-xs font-bold leading-tight ${addForm.stage === s.key ? 'text-violet-700' : 'text-gray-700'}`}>{s.label}</p>
                      <p className="text-[9px] text-gray-400 leading-tight mt-0.5">{s.desc}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-gray-100 shrink-0 flex gap-3">
              <button onClick={() => setShowAdd(false)} className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50">Cancel</button>
              <button
                onClick={addDeal}
                disabled={!addForm.company_name.trim() || !addForm.contact_name.trim() || addSaving}
                className="flex-1 px-4 py-2.5 bg-violet-600 text-white rounded-lg text-sm font-semibold hover:bg-violet-700 disabled:opacity-50 transition-colors"
              >
                {addSaving ? 'Adding…' : 'Add Deal'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
