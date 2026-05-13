'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { DashboardStats } from '@/lib/types';
import type { Insight } from '@/app/api/dashboard/insights/route';

/* ── helpers ── */
function rel(d: string) {
  const diff = Date.now() - new Date(d).getTime();
  const m = Math.floor(diff / 60000), h = Math.floor(m / 60), days = Math.floor(h / 24);
  if (days > 0) return `${days}d ago`; if (h > 0) return `${h}h ago`; if (m > 0) return `${m}m ago`; return 'Just now';
}
function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}
function fmtDate() {
  return new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}
const initials = (name: string) => name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
const AVATAR = ['bg-violet-100 text-violet-700', 'bg-green-100 text-green-700', 'bg-blue-100 text-blue-700', 'bg-orange-100 text-orange-700', 'bg-pink-100 text-pink-700'];
const av = (id: number) => AVATAR[id % AVATAR.length];

const STAGE_COLORS: Record<string, string> = {
  new: 'bg-gray-100 text-gray-600', pending_review: 'bg-amber-100 text-amber-700',
  draft_rejected: 'bg-red-100 text-red-700', email_sent: 'bg-blue-100 text-blue-700',
  replied: 'bg-green-100 text-green-700', sdr_assigned: 'bg-violet-100 text-violet-700',
};
const STAGE_LABELS: Record<string, string> = {
  new: 'New', pending_review: 'Reviewing', draft_rejected: 'Needs Revision',
  email_sent: 'Email Sent', replied: 'Replied', sdr_assigned: 'SDR Assigned',
};

/* ── Insight card ── */
const INSIGHT_STYLES = {
  opportunity: { bg: 'bg-violet-50 border-violet-200', icon: '💡', badge: 'bg-violet-100 text-violet-700', action: 'text-violet-700 hover:text-violet-900' },
  warning:     { bg: 'bg-amber-50 border-amber-200',   icon: '⚠️', badge: 'bg-amber-100 text-amber-700',   action: 'text-amber-700 hover:text-amber-900' },
  trend:       { bg: 'bg-blue-50 border-blue-200',     icon: '📈', badge: 'bg-blue-100 text-blue-700',     action: 'text-blue-700 hover:text-blue-900' },
  success:     { bg: 'bg-green-50 border-green-200',   icon: '✅', badge: 'bg-green-100 text-green-700',   action: 'text-green-700 hover:text-green-900' },
};

function InsightCard({ insight }: { insight: Insight }) {
  const s = INSIGHT_STYLES[insight.type] ?? INSIGHT_STYLES.trend;
  return (
    <div className={`rounded-xl border p-4 ${s.bg}`}>
      <div className="flex items-start gap-3">
        <span className="text-lg leading-none mt-0.5">{s.icon}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <p className="text-sm font-semibold text-gray-900">{insight.title}</p>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${s.badge}`}>{insight.type}</span>
          </div>
          <p className="text-xs text-gray-600 leading-relaxed mb-2">{insight.detail}</p>
          {insight.link ? (
            <Link href={insight.link} className={`text-xs font-semibold ${s.action} transition-colors`}>
              → {insight.action}
            </Link>
          ) : (
            <p className={`text-xs font-semibold ${s.action}`}>→ {insight.action}</p>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Funnel bar ── */
function FunnelBar({ label, value, max, color, link }: { label: string; value: number; max: number; color: string; link: string }) {
  const pct = max > 0 ? Math.max((value / max) * 100, value > 0 ? 4 : 0) : 0;
  return (
    <Link href={link} className="group flex items-center gap-3 hover:bg-gray-50 rounded-lg px-2 py-2 -mx-2 transition-colors">
      <span className="text-xs text-gray-500 w-28 shrink-0 group-hover:text-gray-800 transition-colors truncate">{label}</span>
      <div className="flex-1 h-5 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full transition-all duration-500`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-sm font-bold text-gray-800 w-6 text-right shrink-0">{value}</span>
    </Link>
  );
}

/* ── KPI tile ── */
function KpiTile({ label, value, sub, icon, color, link }: { label: string; value: string | number; sub: string; icon: string; color: string; link: string }) {
  return (
    <Link href={link} className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 hover:shadow-md transition-shadow group">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-3xl font-bold text-gray-900 leading-none mb-1">{value}</p>
          <p className="text-sm font-semibold text-gray-700">{label}</p>
          <p className="text-xs text-gray-400 mt-0.5">{sub}</p>
        </div>
        <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center text-xl shrink-0 group-hover:scale-110 transition-transform`}>
          {icon}
        </div>
      </div>
    </Link>
  );
}

/* ── Main ── */
interface LeadRow { id: number; name: string; company_name: string; stage: string; created_at: string; }
interface ConvRow { id: number; lead_id: number; lead_name: string; lead_company: string; channel: string; subject: string | null; message: string; direction: string; created_at: string; }

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [convs, setConvs] = useState<ConvRow[]>([]);
  const [insights, setInsights] = useState<Insight[]>([]);
  const [insightsLoading, setInsightsLoading] = useState(true);
  const [aiGenerated, setAiGenerated] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch('/api/stats').then(r => r.json()),
      fetch('/api/leads').then(r => r.json()),
      fetch('/api/conversations').then(r => r.json()),
    ]).then(([s, l, c]) => {
      setStats(s);
      setLeads(Array.isArray(l) ? l : []);
      setConvs(Array.isArray(c) ? c : []);
    }).finally(() => setLoading(false));

    fetch('/api/dashboard/insights').then(r => r.json()).then(d => {
      setInsights(d.insights ?? []);
      setAiGenerated(d.aiGenerated ?? false);
    }).catch(() => {}).finally(() => setInsightsLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-screen text-gray-400">
      <svg className="animate-spin w-5 h-5 mr-2" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
      </svg>
      Loading…
    </div>
  );

  const s = stats!;
  const replyRate = (s.emailSent + s.replied) > 0
    ? Math.round((s.replied / (s.emailSent + s.replied)) * 100)
    : 0;
  const actionNeeded = s.pendingReview + s.replied;
  const maxFunnel = Math.max(s.newLeads, 1);

  const pendingLeads  = leads.filter(l => l.stage === 'pending_review' || l.stage === 'draft_rejected');
  const repliedLeads  = leads.filter(l => l.stage === 'replied');
  const recentLeads   = leads.slice(0, 5);
  const recentConvs   = convs.filter(c => c.direction === 'inbound').slice(0, 5);

  const FUNNEL = [
    { label: 'New Leads',      value: s.newLeads,      color: 'bg-gray-400',    link: '/leads'        },
    { label: 'Pending Review', value: s.pendingReview, color: 'bg-amber-400',   link: '/email-drafts' },
    { label: 'Email Sent',     value: s.emailSent,     color: 'bg-blue-500',    link: '/pipeline'     },
    { label: 'Replied',        value: s.replied,       color: 'bg-green-500',   link: '/sdr'          },
    { label: 'SDR Assigned',   value: s.sdrAssigned,   color: 'bg-violet-500',  link: '/sdr'          },
  ];

  return (
    <div className="p-8 max-w-[1400px] mx-auto">

      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{greeting()}, Revathi 👋</h1>
          <p className="text-gray-400 text-sm mt-0.5">{fmtDate()} · {s.totalLeads} leads in pipeline</p>
        </div>
        <Link href="/leads"
          className="flex items-center gap-2 bg-violet-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-violet-700 transition-colors shadow-sm">
          <svg fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          Add Lead
        </Link>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KpiTile label="Total Leads"    value={s.totalLeads}          sub="Active in pipeline"     icon="👥" color="bg-violet-100" link="/leads" />
        <KpiTile label="Reply Rate"     value={`${replyRate}%`}       sub={`${s.replied} replied`} icon="📬" color="bg-green-100"  link="/sdr" />
        <KpiTile label="Action Needed"  value={actionNeeded}          sub="Review or assign SDR"   icon="⚡" color="bg-amber-100"  link="/email-drafts" />
        <KpiTile label="Emails Out"     value={s.emailSent}           sub="Awaiting reply"         icon="✉️" color="bg-blue-100"   link="/pipeline" />
      </div>

      {/* AI Insights + Needs Attention */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">

        {/* AI Insights — 2 cols */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-50">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-violet-600 flex items-center justify-center text-white text-xs">✨</div>
              <h2 className="font-semibold text-gray-900">AI Insights</h2>
              {aiGenerated && (
                <span className="text-xs bg-violet-100 text-violet-700 font-semibold px-2 py-0.5 rounded-full">Claude</span>
              )}
            </div>
            <button
              onClick={() => {
                setInsightsLoading(true);
                fetch('/api/dashboard/insights').then(r => r.json()).then(d => {
                  setInsights(d.insights ?? []); setAiGenerated(d.aiGenerated ?? false);
                }).finally(() => setInsightsLoading(false));
              }}
              className="text-xs text-gray-400 hover:text-violet-600 transition-colors flex items-center gap-1"
            >
              <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className={`w-3.5 h-3.5 ${insightsLoading ? 'animate-spin' : ''}`}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99" />
              </svg>
              Refresh
            </button>
          </div>
          <div className="p-4 space-y-3">
            {insightsLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-20 bg-gray-100 rounded-xl animate-pulse" />
                ))}
              </div>
            ) : insights.length === 0 ? (
              <div className="text-center py-8 text-gray-400 text-sm">
                <p>Add more leads to generate insights.</p>
              </div>
            ) : (
              insights.map((ins, i) => <InsightCard key={i} insight={ins} />)
            )}
          </div>
        </div>

        {/* Needs Attention — 1 col */}
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-50">
            <div className="flex items-center gap-2">
              {actionNeeded > 0 && <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />}
              <h2 className="font-semibold text-gray-900">Needs Attention</h2>
              {actionNeeded > 0 && (
                <span className="text-xs bg-red-100 text-red-700 font-bold px-2 py-0.5 rounded-full">{actionNeeded}</span>
              )}
            </div>
          </div>
          <div className="divide-y divide-gray-50">
            {actionNeeded === 0 && (
              <div className="px-5 py-10 text-center">
                <p className="text-3xl mb-2">🎉</p>
                <p className="text-sm font-medium text-gray-700">All clear!</p>
                <p className="text-xs text-gray-400 mt-0.5">No pending actions</p>
              </div>
            )}

            {/* Pending review */}
            {pendingLeads.slice(0, 3).map(l => (
              <div key={l.id} className="flex items-center gap-3 px-4 py-3">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${av(l.id)}`}>{initials(l.name)}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-gray-900 truncate">{l.name}</p>
                  <p className="text-xs text-gray-400 truncate">{l.company_name}</p>
                </div>
                <span className="bg-amber-100 text-amber-700 text-xs font-medium px-2 py-0.5 rounded-full shrink-0">Review</span>
              </div>
            ))}
            {pendingLeads.length > 3 && (
              <Link href="/email-drafts" className="flex items-center justify-center px-4 py-2.5 text-xs text-amber-600 font-semibold hover:bg-amber-50 transition-colors">
                +{pendingLeads.length - 3} more to review →
              </Link>
            )}

            {/* Replied — needs SDR */}
            {repliedLeads.slice(0, 3).map(l => (
              <div key={l.id} className="flex items-center gap-3 px-4 py-3">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${av(l.id)}`}>{initials(l.name)}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-gray-900 truncate">{l.name}</p>
                  <p className="text-xs text-gray-400 truncate">{l.company_name}</p>
                </div>
                <span className="bg-green-100 text-green-700 text-xs font-medium px-2 py-0.5 rounded-full shrink-0">Assign SDR</span>
              </div>
            ))}
            {repliedLeads.length > 3 && (
              <Link href="/sdr" className="flex items-center justify-center px-4 py-2.5 text-xs text-green-600 font-semibold hover:bg-green-50 transition-colors">
                +{repliedLeads.length - 3} more to assign →
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Pipeline Funnel + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

        {/* Pipeline Funnel — 2 cols */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-100 shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">Pipeline Funnel</h2>
            <Link href="/pipeline" className="text-xs text-violet-600 font-medium hover:underline">Full view →</Link>
          </div>
          <div className="space-y-1">
            {FUNNEL.map(f => (
              <FunnelBar key={f.label} label={f.label} value={f.value} max={maxFunnel} color={f.color} link={f.link} />
            ))}
          </div>
          <div className="mt-4 pt-4 border-t border-gray-50 grid grid-cols-2 gap-3">
            <div className="text-center">
              <p className="text-xl font-bold text-gray-900">{replyRate}%</p>
              <p className="text-xs text-gray-400">Reply rate</p>
            </div>
            <div className="text-center">
              <p className="text-xl font-bold text-gray-900">{s.totalLeads}</p>
              <p className="text-xs text-gray-400">Total leads</p>
            </div>
          </div>
        </div>

        {/* Recent Leads — 1.5 cols */}
        <div className="lg:col-span-1 bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-50">
            <h2 className="font-semibold text-gray-900 text-sm">Recent Leads</h2>
            <Link href="/leads" className="text-xs text-violet-600 font-medium hover:underline">All →</Link>
          </div>
          <div className="divide-y divide-gray-50">
            {recentLeads.length === 0 ? (
              <div className="px-5 py-8 text-center text-xs text-gray-400">No leads yet.</div>
            ) : recentLeads.map(l => (
              <div key={l.id} className="flex items-center gap-2.5 px-4 py-3">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${av(l.id)}`}>{initials(l.name)}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-gray-900 truncate">{l.name}</p>
                  <p className="text-xs text-gray-400 truncate">{l.company_name}</p>
                </div>
                <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium shrink-0 ${STAGE_COLORS[l.stage] ?? 'bg-gray-100 text-gray-500'}`}>
                  {STAGE_LABELS[l.stage] ?? l.stage}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Inbound Replies — 1.5 cols */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-50">
            <h2 className="font-semibold text-gray-900 text-sm">Latest Inbound</h2>
            <Link href="/conversations" className="text-xs text-violet-600 font-medium hover:underline">All →</Link>
          </div>
          <div className="divide-y divide-gray-50">
            {recentConvs.length === 0 ? (
              <div className="px-5 py-8 text-center text-xs text-gray-400">No inbound messages yet.</div>
            ) : recentConvs.map(c => (
              <div key={c.id} className="flex items-start gap-2.5 px-4 py-3">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 ${av(c.lead_id)}`}>{initials(c.lead_name)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span className="text-xs font-semibold text-gray-900">{c.lead_name}</span>
                    <span className={`text-xs px-1.5 py-0.5 rounded-full font-medium ${c.channel === 'email' ? 'bg-blue-50 text-blue-600' : 'bg-green-50 text-green-600'}`}>
                      {c.channel === 'email' ? '✉️' : '💬'}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 truncate">{c.subject || c.message}</p>
                </div>
                <span className="text-xs text-gray-400 shrink-0 mt-0.5">{rel(c.created_at)}</span>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
