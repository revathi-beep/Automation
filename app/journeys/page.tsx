'use client';
import { useState, useEffect, useCallback } from 'react';

/* ─── Types ──────────────────────────────────────────────────────────────── */
interface Lead { id: number; name: string; company_name: string; job_title: string | null; stage: string; }
interface Touchpoint {
  id: number; lead_id: number; type: string; source: string;
  page: string; description: string; duration_minutes: number | null; occurred_at: string;
}
interface TimeRow { key: string; ts: string; events: Touchpoint[]; }
interface WeekGroup { label: string; rows: TimeRow[]; }

/* ─── Touchpoint type config ─────────────────────────────────────────────── */
const TYPES: Record<string, { label: string; title: string; border: string; bg: string }> = {
  web_session:      { label: 'Web Session',          title: 'text-blue-600',    border: 'border-blue-400',    bg: 'bg-blue-50'    },
  email_open:       { label: 'Email Open',            title: 'text-blue-600',    border: 'border-blue-400',    bg: 'bg-blue-50'    },
  email_click:      { label: 'Email Click',           title: 'text-blue-700',    border: 'border-blue-500',    bg: 'bg-blue-50'    },
  linkedin_ad:      { label: 'LinkedIn Ad',           title: 'text-blue-800',    border: 'border-blue-700',    bg: 'bg-blue-50'    },
  google_search:    { label: 'Google Search',         title: 'text-green-600',   border: 'border-green-400',   bg: 'bg-green-50'   },
  webinar:          { label: 'Webinar Attended',      title: 'text-violet-600',  border: 'border-violet-400',  bg: 'bg-violet-50'  },
  trial_signup:     { label: 'Signed Up for Trial',   title: 'text-emerald-600', border: 'border-emerald-400', bg: 'bg-emerald-50' },
  demo_request:     { label: 'Demo Request',          title: 'text-emerald-600', border: 'border-emerald-400', bg: 'bg-emerald-50' },
  page_view:        { label: 'Page View',             title: 'text-slate-600',   border: 'border-slate-300',   bg: 'bg-slate-50'   },
  pricing_page:     { label: 'Pricing Page',          title: 'text-blue-500',    border: 'border-blue-300',    bg: 'bg-blue-50'    },
  phone_call:       { label: 'Phone Call',            title: 'text-gray-600',    border: 'border-gray-300',    bg: 'bg-gray-50'    },
  whatsapp:         { label: 'WhatsApp',              title: 'text-green-700',   border: 'border-green-400',   bg: 'bg-green-50'   },
  content_download: { label: 'Content Download',      title: 'text-amber-600',   border: 'border-amber-400',   bg: 'bg-amber-50'   },
  social_media:     { label: 'Social Media',          title: 'text-violet-600',  border: 'border-violet-400',  bg: 'bg-violet-50'  },
  direct_visit:     { label: 'Direct Visit',          title: 'text-gray-500',    border: 'border-gray-300',    bg: 'bg-gray-50'    },
  other:            { label: 'Other',                 title: 'text-gray-500',    border: 'border-gray-200',    bg: 'bg-gray-50'    },
};

const SOURCES = ['Google Search','LinkedIn Ad','LinkedIn Organic','Email Campaign','Direct URL','Facebook Ad','Twitter/X','Referral','Cold Outreach','Organic Social','Other'];
const AVATAR_COLORS = ['bg-violet-100 text-violet-700','bg-blue-100 text-blue-700','bg-green-100 text-green-700','bg-amber-100 text-amber-700','bg-pink-100 text-pink-700'];

/* ─── Icon helper ────────────────────────────────────────────────────────── */
function TpIcon({ type, cls }: { type: string; cls?: string }) {
  const c = `w-4 h-4 ${cls ?? ''}`;
  const p = (d: string) => <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={c}><path strokeLinecap="round" strokeLinejoin="round" d={d} /></svg>;
  switch (type) {
    case 'web_session': case 'page_view': case 'pricing_page': case 'direct_visit':
      return p('M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-1.605.42-3.113 1.157-4.418');
    case 'email_open': case 'email_click':
      return p('M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75');
    case 'linkedin_ad':
      return p('M20.25 14.15v4.25c0 1.094-.787 2.036-1.872 2.18-2.087.277-4.216.42-6.378.42s-4.291-.143-6.378-.42c-1.085-.144-1.872-1.086-1.872-2.18v-4.25m16.5 0a2.18 2.18 0 00.75-1.661V8.706c0-1.081-.768-2.015-1.837-2.175a48.114 48.114 0 00-3.413-.387m4.5 8.006c-.194.165-.42.295-.673.38A23.978 23.978 0 0112 15.75c-2.648 0-5.195-.429-7.577-1.22a2.016 2.016 0 01-.673-.38m0 0A2.18 2.18 0 013 12.489V8.706c0-1.081.768-2.015 1.837-2.175a48.111 48.111 0 013.413-.387m7.5 0V5.25A2.25 2.25 0 0013.5 3h-3a2.25 2.25 0 00-2.25 2.25v.894m7.5 0a48.667 48.667 0 00-7.5 0M12 12.75h.008v.008H12v-.008z');
    case 'google_search':
      return p('M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z');
    case 'webinar':
      return p('M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z');
    case 'trial_signup': case 'demo_request':
      return p('M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z');
    case 'phone_call':
      return p('M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z');
    case 'whatsapp': case 'social_media':
      return p('M8.625 9.75a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375m-13.5 3.01c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.14 1.14 0 01.778-.332 48.294 48.294 0 005.83-.498c1.585-.233 2.708-1.626 2.708-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z');
    case 'content_download':
      return p('M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3');
    default:
      return p('M9.879 7.519c1.171-1.025 3.071-1.025 4.242 0 1.172 1.025 1.172 2.687 0 3.712-.203.179-.43.326-.67.442-.745.361-1.45.999-1.45 1.827v.75M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9 5.25h.008v.008H12v-.008z');
  }
}

/* ─── Date helpers ────────────────────────────────────────────────────────── */
function fmtDate(ts: string) { return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); }
function fmtTime(ts: string) { return new Date(ts).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }); }
function localNow() { return new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16); }

/* ─── Group helpers ──────────────────────────────────────────────────────── */
function buildRows(tps: Touchpoint[]): TimeRow[] {
  const map = new Map<string, Touchpoint[]>();
  for (const tp of tps) {
    const key = tp.occurred_at.slice(0, 16);
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(tp);
  }
  return Array.from(map.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([key, events]) => ({ key, ts: events[0].occurred_at, events }));
}

function buildWeeks(rows: TimeRow[]): WeekGroup[] {
  function weekKey(ts: string) {
    const d = new Date(ts);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    const s = new Date(d); s.setDate(diff); s.setHours(0,0,0,0);
    return s.toISOString().slice(0, 10);
  }
  const groups = new Map<string, TimeRow[]>();
  for (const row of rows) {
    const k = weekKey(row.ts);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k)!.push(row);
  }
  const mo = (d: Date) => d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' }).toUpperCase();
  return Array.from(groups.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([k, rows]) => {
      const s = new Date(k + 'T00:00:00');
      const e = new Date(s); e.setDate(e.getDate() + 6);
      return { label: `${mo(s)} – ${mo(e)}`, rows };
    });
}

/* ─── Touchpoint card ────────────────────────────────────────────────────── */
function TpCard({ tp, onDelete }: { tp: Touchpoint; onDelete: () => void }) {
  const cfg = TYPES[tp.type] ?? TYPES.other;
  return (
    <div className={`relative rounded-xl border ${cfg.border} bg-white shadow-sm px-4 py-3 mb-2 last:mb-0 group/card`}>
      <div className={`flex items-center gap-1.5 mb-1.5 ${cfg.title}`}>
        <TpIcon type={tp.type} />
        <span className="text-xs font-semibold">{cfg.label}</span>
      </div>
      {tp.source && <p className="text-[10px] text-gray-400 mb-1">via {tp.source}</p>}
      {tp.page && <p className="text-[10px] text-blue-500 truncate mb-1">{tp.page}</p>}
      {tp.description && <p className="text-xs text-gray-600 leading-snug">{tp.description}</p>}
      {tp.duration_minutes != null && <p className="text-[10px] text-gray-400 mt-1">Active {tp.duration_minutes}m</p>}
      <button
        onClick={onDelete}
        className="absolute top-2 right-2 opacity-0 group-hover/card:opacity-100 p-0.5 text-gray-300 hover:text-red-500 transition-all rounded"
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3 h-3"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
      </button>
    </div>
  );
}

/* ─── Main page ──────────────────────────────────────────────────────────── */
export default function JourneysPage() {
  const [viewLeads, setViewLeads] = useState<Lead[]>([]);
  const [touchpoints, setTouchpoints] = useState<Touchpoint[]>([]);
  const [allLeads, setAllLeads] = useState<Lead[]>([]);

  // Lead picker modal
  const [showLeadPicker, setShowLeadPicker] = useState(false);
  const [leadSearch, setLeadSearch] = useState('');

  // Add touchpoint modal
  const [showAddTP, setShowAddTP] = useState(false);
  const [tpLeadId, setTpLeadId] = useState<number | ''>('');
  const [tpType, setTpType] = useState('web_session');
  const [tpSource, setTpSource] = useState('');
  const [tpPage, setTpPage] = useState('');
  const [tpDesc, setTpDesc] = useState('');
  const [tpDuration, setTpDuration] = useState('');
  const [tpAt, setTpAt] = useState(localNow());
  const [tpSaving, setTpSaving] = useState(false);

  useEffect(() => {
    fetch('/api/leads').then(r => r.json()).then(d => setAllLeads(Array.isArray(d) ? d : []));
  }, []);

  const loadTouchpoints = useCallback(() => {
    if (viewLeads.length === 0) { setTouchpoints([]); return; }
    const ids = viewLeads.map(l => l.id).join(',');
    fetch(`/api/journeys?lead_ids=${ids}`).then(r => r.json()).then(d => setTouchpoints(Array.isArray(d) ? d : []));
  }, [viewLeads]);

  useEffect(() => { loadTouchpoints(); }, [loadTouchpoints]);

  function addLeadToView(lead: Lead) {
    if (viewLeads.some(l => l.id === lead.id) || viewLeads.length >= 4) return;
    setViewLeads(prev => [...prev, lead]);
    setShowLeadPicker(false);
    setLeadSearch('');
  }

  function removeLeadFromView(id: number) {
    setViewLeads(prev => prev.filter(l => l.id !== id));
  }

  async function deleteTP(id: number) {
    await fetch(`/api/journeys/${id}`, { method: 'DELETE' });
    loadTouchpoints();
  }

  async function submitTP() {
    if (!tpLeadId || !tpType) return;
    setTpSaving(true);
    await fetch('/api/journeys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lead_id: tpLeadId,
        type: tpType,
        source: tpSource,
        page: tpPage,
        description: tpDesc,
        duration_minutes: ['web_session', 'phone_call', 'webinar', 'demo_request'].includes(tpType) && tpDuration ? parseInt(tpDuration) : null,
        occurred_at: new Date(tpAt).toISOString(),
      }),
    });
    setTpSaving(false);
    setShowAddTP(false);
    setTpLeadId(''); setTpType('web_session'); setTpSource(''); setTpPage(''); setTpDesc(''); setTpDuration(''); setTpAt(localNow());
    loadTouchpoints();
  }

  const weekGroups = buildWeeks(buildRows(touchpoints));
  const N = viewLeads.length;
  const gridCols = `200px repeat(${N}, minmax(220px, 1fr))`;
  const filteredLeads = allLeads.filter(l =>
    !viewLeads.some(v => v.id === l.id) &&
    (!leadSearch || l.name.toLowerCase().includes(leadSearch.toLowerCase()) || l.company_name.toLowerCase().includes(leadSearch.toLowerCase()))
  );

  return (
    <div className="flex flex-col h-screen overflow-hidden">

      {/* Page header */}
      <div className="shrink-0 flex items-center justify-between px-8 py-4 bg-white border-b border-gray-100">
        <div>
          <h1 className="text-xl font-bold text-gray-900">User Journey Map</h1>
          <p className="text-gray-500 text-xs mt-0.5">Track every touchpoint — website visits, ads, emails, events</p>
        </div>
        <div className="flex items-center gap-2">
          {viewLeads.length < 4 && (
            <button
              onClick={() => setShowLeadPicker(true)}
              className="flex items-center gap-1.5 px-3 py-2 border border-gray-200 text-gray-600 rounded-lg text-xs font-medium hover:bg-gray-50 hover:border-gray-300 transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" /></svg>
              Add Contact
            </button>
          )}
          {viewLeads.length > 0 && (
            <button
              onClick={() => { setTpLeadId(viewLeads[0].id); setShowAddTP(true); }}
              className="flex items-center gap-1.5 px-3 py-2 bg-violet-600 text-white rounded-lg text-xs font-medium hover:bg-violet-700 transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>
              Add Touchpoint
            </button>
          )}
        </div>
      </div>

      {/* Empty state */}
      {viewLeads.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-4 bg-gray-50">
          <div className="w-16 h-16 bg-violet-100 rounded-2xl flex items-center justify-center">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-8 h-8 text-violet-500">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
            </svg>
          </div>
          <div className="text-center">
            <p className="text-sm font-semibold text-gray-700">Start mapping a journey</p>
            <p className="text-xs text-gray-400 mt-1">Add up to 4 contacts to compare their touchpoints side-by-side</p>
          </div>
          <button
            onClick={() => setShowLeadPicker(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-violet-600 text-white rounded-xl text-sm font-medium hover:bg-violet-700 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>
            Add Contact
          </button>
        </div>
      ) : (
        /* Journey grid */
        <div className="flex-1 overflow-auto bg-white">
          <div style={{ minWidth: `${200 + N * 240}px` }}>

            {/* Sticky column headers */}
            <div className="sticky top-0 z-20 bg-white border-b-2 border-gray-100 shadow-sm" style={{ display: 'grid', gridTemplateColumns: gridCols }}>
              {/* Date/time header */}
              <div className="px-6 py-4 border-r border-gray-100">
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Date and Time</p>
              </div>
              {/* Lead columns */}
              {viewLeads.map((lead, i) => (
                <div key={lead.id} className="px-5 py-3 border-r border-gray-100 flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-sm font-bold shrink-0 ${AVATAR_COLORS[i % AVATAR_COLORS.length]}`}>
                    {lead.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">{lead.name}</p>
                    <p className="text-xs text-gray-500 truncate">{lead.job_title || lead.company_name}</p>
                  </div>
                  <button
                    onClick={() => removeLeadFromView(lead.id)}
                    className="p-1 text-gray-300 hover:text-red-400 transition-colors shrink-0"
                    title="Remove from view"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
                </div>
              ))}
            </div>

            {/* Timeline body */}
            {weekGroups.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 gap-3">
                <p className="text-sm text-gray-400">No touchpoints yet.</p>
                <button onClick={() => setShowAddTP(true)} className="text-violet-600 text-xs font-medium hover:underline">Add first touchpoint →</button>
              </div>
            ) : weekGroups.map(week => (
              <div key={week.label}>
                {/* Week banner */}
                <div className="bg-blue-50 border-b border-blue-100 px-6 py-2">
                  <span className="text-xs font-bold text-blue-600 tracking-wider">{week.label}</span>
                </div>

                {/* Time rows */}
                {week.rows.map(row => (
                  <div
                    key={row.key}
                    className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors"
                    style={{ display: 'grid', gridTemplateColumns: gridCols }}
                  >
                    {/* Date/time cell */}
                    <div className="px-6 py-5 border-r border-gray-100 shrink-0">
                      <p className="text-sm font-semibold text-gray-800 leading-tight">{fmtDate(row.ts)}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{fmtTime(row.ts)}</p>
                    </div>

                    {/* Lead event cells */}
                    {viewLeads.map(lead => {
                      const events = row.events.filter(e => e.lead_id === lead.id);
                      return (
                        <div key={lead.id} className="relative px-4 py-4 border-r border-gray-100 min-h-[80px]">
                          {/* Vertical timeline line */}
                          <div className="absolute left-1/2 top-0 bottom-0 w-px bg-blue-100 -translate-x-1/2 pointer-events-none" />
                          {/* Cards */}
                          <div className="relative z-10">
                            {events.map(tp => (
                              <TpCard key={tp.id} tp={tp} onDelete={() => deleteTP(tp.id)} />
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Add Lead Picker Modal ── */}
      {showLeadPicker && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm max-h-[70vh] flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 shrink-0">
              <h2 className="text-sm font-semibold text-gray-900">Add Contact to Journey</h2>
              <button onClick={() => { setShowLeadPicker(false); setLeadSearch(''); }} className="text-gray-400 hover:text-gray-600">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="px-4 py-3 border-b border-gray-100 shrink-0">
              <input
                value={leadSearch}
                onChange={e => setLeadSearch(e.target.value)}
                placeholder="Search leads..."
                autoFocus
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
            <div className="flex-1 overflow-y-auto px-2 py-2">
              {filteredLeads.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-6">{leadSearch ? 'No leads match.' : 'All leads are already in view.'}</p>
              ) : filteredLeads.map(lead => (
                <button
                  key={lead.id}
                  onClick={() => addLeadToView(lead)}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-violet-50 transition-colors text-left"
                >
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${AVATAR_COLORS[lead.id % AVATAR_COLORS.length]}`}>
                    {lead.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-800">{lead.name}</p>
                    <p className="text-xs text-gray-500">{lead.company_name}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Add Touchpoint Modal ── */}
      {showAddTP && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
              <h2 className="text-sm font-semibold text-gray-900">Add Touchpoint</h2>
              <button onClick={() => setShowAddTP(false)} className="text-gray-400 hover:text-gray-600">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
              {/* Contact */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Contact *</label>
                <select
                  value={tpLeadId}
                  onChange={e => setTpLeadId(parseInt(e.target.value))}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 bg-white"
                >
                  <option value="">Select contact…</option>
                  {viewLeads.map(l => <option key={l.id} value={l.id}>{l.name} — {l.company_name}</option>)}
                </select>
              </div>

              {/* Touchpoint type */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Touchpoint Type *</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {Object.entries(TYPES).map(([key, cfg]) => (
                    <button
                      key={key}
                      onClick={() => setTpType(key)}
                      className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg border text-xs font-medium transition-colors text-left ${tpType === key ? `${cfg.border} ${cfg.bg} ${cfg.title}` : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}
                    >
                      <TpIcon type={key} cls={tpType === key ? cfg.title : 'text-gray-400'} />
                      {cfg.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Source */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Source / Channel</label>
                <select
                  value={tpSource}
                  onChange={e => setTpSource(e.target.value)}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 bg-white"
                >
                  <option value="">Select source…</option>
                  {SOURCES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>

              {/* Page / URL */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Page / URL</label>
                <input
                  value={tpPage}
                  onChange={e => setTpPage(e.target.value)}
                  placeholder="e.g. /pricing, linkedin.com/ads/…"
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Notes / Description</label>
                <textarea
                  value={tpDesc}
                  onChange={e => setTpDesc(e.target.value)}
                  rows={2}
                  placeholder="e.g. Active for 12m on Pricing page, Clicked Upgrade link…"
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none"
                />
              </div>

              {/* Duration — for sessions, calls, meetings */}
              {['web_session', 'phone_call', 'webinar', 'demo_request'].includes(tpType) && (
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Duration (minutes)</label>
                  <input
                    type="number"
                    min={1}
                    value={tpDuration}
                    onChange={e => setTpDuration(e.target.value)}
                    placeholder="e.g. 30"
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />
                </div>
              )}

              {/* Date/time */}
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Date & Time *</label>
                <input
                  type="datetime-local"
                  value={tpAt}
                  onChange={e => setTpAt(e.target.value)}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-gray-100 shrink-0 flex items-center gap-3">
              <button onClick={() => setShowAddTP(false)} className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">
                Cancel
              </button>
              <button
                onClick={submitTP}
                disabled={!tpLeadId || !tpType || tpSaving}
                className="ml-auto px-6 py-2 bg-violet-600 text-white rounded-lg text-sm font-medium hover:bg-violet-700 disabled:opacity-50 transition-colors"
              >
                {tpSaving ? 'Saving…' : 'Add Touchpoint'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
