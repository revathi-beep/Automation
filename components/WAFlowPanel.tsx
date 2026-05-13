'use client';
import { useEffect, useState, useCallback } from 'react';

interface FlowButton { value: string; label: string; next: string; }
interface CollectedData { industry?: string; painPoint?: string; revenue?: string; wipValue?: string; otdRate?: string; assessmentDate?: string; nurtureFreq?: string; }

export interface LeadFlow {
  id: number;
  lead_id: number;
  lead_name: string;
  lead_company: string;
  phone: string;
  current_node: string;
  node_name: string;
  node_stage: number;
  stage_label: string;
  current_message: string;
  buttons: FlowButton[] | null;
  awaits_free_text: boolean;
  free_text_prompt: string | null;
  is_terminal: boolean;
  unsubscribed: number;
  collected_data: CollectedData;
  enrolled_at: string;
  node_entered_at: string | null;
}

interface ConvMessage { id: number; channel: string; message: string; direction: string; created_at: string; }

const STAGE_COLORS: Record<number, string> = {
  1: 'bg-orange-100 text-orange-700',
  2: 'bg-yellow-100 text-yellow-700',
  3: 'bg-teal-100 text-teal-700',
  4: 'bg-blue-100 text-blue-700',
  5: 'bg-purple-100 text-purple-700',
  6: 'bg-green-100 text-green-700',
  7: 'bg-gray-100 text-gray-600',
};

function rel(d: string) {
  const diff = Date.now() - new Date(d).getTime();
  const m = Math.floor(diff / 60000), h = Math.floor(m / 60), days = Math.floor(h / 24);
  if (days > 0) return `${days}d ago`;
  if (h > 0) return `${h}h ago`;
  if (m > 0) return `${m}m ago`;
  return 'Just now';
}

export default function WAFlowPanel() {
  const [flows, setFlows] = useState<LeadFlow[]>([]);
  const [selected, setSelected] = useState<LeadFlow | null>(null);
  const [convs, setConvs] = useState<ConvMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);
  const [freeText, setFreeText] = useState('');
  const [search, setSearch] = useState('');

  const loadFlows = useCallback(async () => {
    const data = await fetch('/api/whatsapp/flow').then(r => r.json());
    if (Array.isArray(data)) {
      setFlows(data);
      setSelected(prev => prev ? (data.find((f: LeadFlow) => f.lead_id === prev.lead_id) ?? null) : null);
    }
    setLoading(false);
  }, []);

  useEffect(() => { loadFlows(); }, [loadFlows]);

  async function loadConversations(leadId: number) {
    const data = await fetch(`/api/leads/${leadId}`).then(r => r.json());
    if (data?.conversations) {
      setConvs(
        [...data.conversations]
          .filter((c: ConvMessage) => c.channel === 'whatsapp')
          .sort((a: ConvMessage, b: ConvMessage) => {
            const td = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
            return td !== 0 ? td : a.id - b.id;
          })
      );
    }
  }

  async function selectLead(flow: LeadFlow) {
    setSelected(flow);
    setFreeText('');
    await loadConversations(flow.lead_id);
  }

  async function handleButton(buttonValue: string) {
    if (!selected || acting) return;
    setActing(true);
    const res = await fetch(`/api/whatsapp/${selected.lead_id}/advance`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'button', value: buttonValue }),
    }).then(r => r.json());
    setActing(false);
    if (!res.error) { await loadFlows(); await loadConversations(selected.lead_id); }
  }

  async function handleFreeText() {
    if (!selected || !freeText.trim() || acting) return;
    setActing(true);
    await fetch(`/api/whatsapp/${selected.lead_id}/advance`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'text', value: freeText.trim() }),
    }).then(r => r.json());
    setFreeText('');
    setActing(false);
    await loadFlows();
    await loadConversations(selected.lead_id);
  }

  const filtered = flows.filter(f =>
    !search ||
    f.lead_name.toLowerCase().includes(search.toLowerCase()) ||
    f.lead_company.toLowerCase().includes(search.toLowerCase())
  );

  const stats = {
    total: flows.length,
    active: flows.filter(f => !f.unsubscribed && !f.is_terminal).length,
    booked: flows.filter(f => ['assessment_confirmed', 'pre_call_complete', 'day_before_reminder', 'post_assessment', 'pilot_invitation', 'pilot_confirmed'].includes(f.current_node)).length,
    unsubscribed: flows.filter(f => f.unsubscribed).length,
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Stats bar */}
      <div className="px-5 py-3 bg-white border-b border-gray-100 shrink-0">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-bold text-gray-900">WhatsApp Automation Flow</p>
            <p className="text-[11px] text-gray-400 mt-0.5">PatternLab 7-stage sales sequence · simulate lead responses</p>
          </div>
          <div className="flex items-center gap-5">
            {[
              { label: 'Enrolled', value: stats.total, color: 'text-gray-700' },
              { label: 'Active', value: stats.active, color: 'text-green-600' },
              { label: 'Booked', value: stats.booked, color: 'text-blue-600' },
              { label: 'Unsub', value: stats.unsubscribed, color: 'text-red-500' },
            ].map(s => (
              <div key={s.label} className="text-center">
                <p className={`text-lg font-bold leading-none ${s.color}`}>{s.value}</p>
                <p className="text-[9px] text-gray-400 mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Lead list */}
        <div className="w-60 border-r border-gray-100 bg-white flex flex-col shrink-0">
          <div className="px-3 py-2.5 border-b border-gray-100">
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search leads..."
              className="w-full px-3 py-1.5 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-green-400 bg-gray-50"
            />
          </div>
          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="flex justify-center py-10">
                <svg className="animate-spin w-4 h-4 text-gray-300" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              </div>
            ) : filtered.length === 0 ? (
              <p className="text-xs text-gray-400 text-center py-8">{search ? 'No matches.' : 'No leads enrolled yet.'}</p>
            ) : filtered.map(flow => {
              const isActive = selected?.lead_id === flow.lead_id;
              return (
                <button
                  key={flow.id}
                  onClick={() => selectLead(flow)}
                  className={`w-full text-left px-3 py-2.5 border-b border-gray-50 transition-colors ${isActive ? 'bg-green-50 border-l-2 border-l-green-500' : 'hover:bg-gray-50'}`}
                >
                  <div className="flex items-start justify-between gap-1">
                    <div className="min-w-0">
                      <p className={`text-xs font-semibold truncate ${isActive ? 'text-green-900' : 'text-gray-800'}`}>{flow.lead_name}</p>
                      <p className="text-[10px] text-gray-500 truncate">{flow.lead_company}</p>
                    </div>
                    {flow.unsubscribed ? <span className="text-[8px] px-1 py-0.5 bg-red-50 text-red-500 rounded shrink-0">Unsub</span> : null}
                  </div>
                  <div className="mt-1 flex items-center gap-1 flex-wrap">
                    <span className={`text-[8px] px-1.5 py-0.5 rounded-full font-semibold ${STAGE_COLORS[flow.node_stage] ?? 'bg-gray-100 text-gray-500'}`}>
                      S{flow.node_stage}
                    </span>
                    <span className="text-[9px] text-gray-400 truncate">{flow.node_name}</span>
                  </div>
                  {flow.node_entered_at && <p className="text-[8px] text-gray-300 mt-0.5">{rel(flow.node_entered_at)}</p>}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: conversation + action */}
        {!selected ? (
          <div className="flex-1 flex items-center justify-center bg-gray-50">
            <div className="text-center">
              <div className="w-12 h-12 bg-green-100 rounded-2xl flex items-center justify-center mx-auto mb-2">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6 text-green-600">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
                </svg>
              </div>
              <p className="text-xs font-medium text-gray-500">Select a lead to view their flow</p>
              <p className="text-[10px] text-gray-400 mt-1">Simulate responses to advance the sequence</p>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col overflow-hidden bg-gray-50">
            {/* Lead header */}
            <div className="px-5 py-3 bg-white border-b border-gray-100 shrink-0">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-gray-900">{selected.lead_name}</p>
                  <p className="text-[11px] text-gray-500">{selected.lead_company} · {selected.phone}</p>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap justify-end">
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${STAGE_COLORS[selected.node_stage] ?? 'bg-gray-100 text-gray-500'}`}>
                    Stage {selected.node_stage} — {selected.stage_label}
                  </span>
                  <span className="text-[10px] px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">{selected.node_name}</span>
                  {selected.unsubscribed ? <span className="text-[10px] px-2 py-0.5 bg-red-50 text-red-500 rounded-full">Unsubscribed</span> : null}
                </div>
              </div>
              {Object.keys(selected.collected_data).length > 0 && (
                <div className="flex gap-1.5 mt-2 flex-wrap">
                  {selected.collected_data.industry && <span className="text-[9px] px-1.5 py-0.5 bg-teal-50 text-teal-700 rounded-full">🏭 {selected.collected_data.industry}</span>}
                  {selected.collected_data.painPoint && <span className="text-[9px] px-1.5 py-0.5 bg-red-50 text-red-600 rounded-full">🔴 {selected.collected_data.painPoint}</span>}
                  {selected.collected_data.revenue && <span className="text-[9px] px-1.5 py-0.5 bg-blue-50 text-blue-600 rounded-full">💰 {selected.collected_data.revenue}</span>}
                  {selected.collected_data.otdRate && <span className="text-[9px] px-1.5 py-0.5 bg-orange-50 text-orange-600 rounded-full">📊 OTD: {selected.collected_data.otdRate}</span>}
                  {selected.collected_data.assessmentDate && <span className="text-[9px] px-1.5 py-0.5 bg-green-50 text-green-700 rounded-full">📅 {selected.collected_data.assessmentDate}</span>}
                </div>
              )}
            </div>

            {/* Chat thread */}
            <div className="flex-1 overflow-y-auto px-5 py-3 space-y-2.5">
              {convs.length === 0 ? (
                <p className="text-center text-xs text-gray-400 py-8">No messages yet.</p>
              ) : convs.map(msg => (
                <div key={msg.id} className={`flex ${msg.direction === 'outbound' ? 'justify-start' : 'justify-end'}`}>
                  <div className={`max-w-[75%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap shadow-sm ${
                    msg.direction === 'outbound'
                      ? 'bg-white border border-gray-100 text-gray-800 rounded-tl-sm'
                      : 'bg-green-500 text-white rounded-tr-sm'
                  }`}>
                    {msg.message}
                    <p className={`text-[8px] mt-1 ${msg.direction === 'outbound' ? 'text-gray-400' : 'text-green-100'}`}>{rel(msg.created_at)}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Action panel */}
            <div className="border-t border-gray-200 bg-white shrink-0">
              <div className="px-5 pt-3 pb-3 border-b border-gray-100">
                <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Current Node — {selected.node_name}</p>
                <div className="bg-gray-50 rounded-lg p-2.5 max-h-28 overflow-y-auto">
                  <p className="text-[10px] text-gray-600 whitespace-pre-wrap leading-relaxed">{selected.current_message}</p>
                </div>
              </div>

              {selected.is_terminal ? (
                <p className="text-xs text-gray-400 text-center py-3">Terminal state.</p>
              ) : selected.unsubscribed ? (
                <p className="text-xs text-red-400 text-center py-3">Lead unsubscribed.</p>
              ) : selected.awaits_free_text ? (
                <div className="px-5 py-3">
                  <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Simulate Lead Reply</p>
                  <div className="flex gap-2">
                    <input
                      value={freeText}
                      onChange={e => setFreeText(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleFreeText()}
                      placeholder={selected.free_text_prompt ?? 'Type lead reply...'}
                      className="flex-1 px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                    <button onClick={handleFreeText} disabled={!freeText.trim() || acting}
                      className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-medium hover:bg-green-700 disabled:opacity-50 transition-colors">
                      {acting ? '…' : 'Send →'}
                    </button>
                  </div>
                </div>
              ) : selected.buttons && selected.buttons.length > 0 ? (
                <div className="px-5 py-3">
                  <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-wider mb-1.5">Simulate Button Click</p>
                  <div className="flex flex-wrap gap-1.5">
                    {selected.buttons.map(btn => (
                      <button key={btn.value} onClick={() => handleButton(btn.value)} disabled={acting}
                        className="px-2.5 py-1.5 bg-green-50 border border-green-200 text-green-800 rounded-lg text-xs font-medium hover:bg-green-100 disabled:opacity-50 transition-colors">
                        {btn.label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-gray-400 text-center py-3">Awaiting next scheduled message.</p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
