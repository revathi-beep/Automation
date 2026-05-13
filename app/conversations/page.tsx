'use client';
import { useEffect, useState, useCallback, useRef } from 'react';

interface ConvMessage {
  id: number;
  lead_id: number;
  lead_name: string;
  lead_company: string;
  lead_email: string;
  channel: 'email' | 'whatsapp';
  subject: string | null;
  message: string;
  direction: 'inbound' | 'outbound';
  created_at: string;
}

interface LeadSummary {
  lead_id: number;
  lead_name: string;
  lead_company: string;
  lead_email: string;
  phone?: string;
  latest_message: string;
  latest_at: string;
  latest_channel: 'email' | 'whatsapp';
  latest_direction: 'inbound' | 'outbound';
  email_count: number;
  wa_count: number;
}

const AVATAR_COLORS = [
  'bg-violet-100 text-violet-700',
  'bg-green-100 text-green-700',
  'bg-blue-100 text-blue-700',
  'bg-orange-100 text-orange-700',
  'bg-pink-100 text-pink-700',
  'bg-teal-100 text-teal-700',
];

function initials(name: string) {
  return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

function fmt(d: string) {
  const date = new Date(d);
  const diff = Date.now() - date.getTime();
  const m = Math.floor(diff / 60000);
  const h = Math.floor(m / 60);
  const days = Math.floor(h / 24);
  if (days > 1) return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  if (days === 1) return 'Yesterday';
  if (h > 0) return `${h}h ago`;
  if (m > 0) return `${m}m ago`;
  return 'Just now';
}

function fmtFull(d: string) {
  return new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: true });
}

function groupByLead(convs: ConvMessage[]): LeadSummary[] {
  const map = new Map<number, LeadSummary>();
  for (const c of convs) {
    const existing = map.get(c.lead_id);
    if (!existing) {
      map.set(c.lead_id, {
        lead_id: c.lead_id,
        lead_name: c.lead_name,
        lead_company: c.lead_company,
        lead_email: c.lead_email,
        latest_message: c.message,
        latest_at: c.created_at,
        latest_channel: c.channel,
        latest_direction: c.direction,
        email_count: c.channel === 'email' ? 1 : 0,
        wa_count: c.channel === 'whatsapp' ? 1 : 0,
      });
    } else {
      if (c.channel === 'email') existing.email_count++;
      else existing.wa_count++;
      if (new Date(c.created_at) > new Date(existing.latest_at)) {
        existing.latest_message = c.message;
        existing.latest_at = c.created_at;
        existing.latest_channel = c.channel;
        existing.latest_direction = c.direction;
      }
    }
  }
  return Array.from(map.values()).sort((a, b) => new Date(b.latest_at).getTime() - new Date(a.latest_at).getTime());
}

export default function ConversationsPage() {
  const [allConvs, setAllConvs] = useState<ConvMessage[]>([]);
  const [leads, setLeads] = useState<LeadSummary[]>([]);
  const [selected, setSelected] = useState<LeadSummary | null>(null);
  const [threadConvs, setThreadConvs] = useState<ConvMessage[]>([]);
  const [channelFilter, setChannelFilter] = useState<'all' | 'email' | 'whatsapp'>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [threadLoading, setThreadLoading] = useState(false);
  // Compose
  const [composeChannel, setComposeChannel] = useState<'whatsapp' | 'email'>('whatsapp');
  const [composeSubject, setComposeSubject] = useState('');
  const [composeBody, setComposeBody] = useState('');
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState<{ ok: boolean; msg: string } | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const threadBottomRef = useRef<HTMLDivElement>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    const data = await fetch('/api/conversations').then(r => r.json());
    if (Array.isArray(data)) {
      setAllConvs(data);
      setLeads(groupByLead(data));
    }
    setLoading(false);
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  async function selectLead(lead: LeadSummary) {
    setSelected(lead);
    setChannelFilter('all');
    setComposeBody('');
    setComposeSubject('');
    setSendResult(null);
    setThreadLoading(true);
    const data = await fetch(`/api/leads/${lead.lead_id}`).then(r => r.json());
    if (data?.lead?.phone) {
      setSelected(prev => prev ? { ...prev, phone: data.lead.phone } : null);
    }
    if (data?.conversations) {
      const sorted = [...data.conversations].sort((a: ConvMessage, b: ConvMessage) => {
        const td = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
        return td !== 0 ? td : a.id - b.id;
      });
      setThreadConvs(sorted);
    }
    setThreadLoading(false);
    setTimeout(() => threadBottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 150);
  }

  async function sendMessage() {
    if (!selected || sending) return;
    if (composeChannel === 'whatsapp' && !composeBody.trim()) return;
    if (composeChannel === 'email' && (!composeSubject.trim() || !composeBody.trim())) return;

    setSending(true);
    setSendResult(null);
    try {
      if (composeChannel === 'whatsapp') {
        const res = await fetch(`/api/leads/${selected.lead_id}/send-whatsapp`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: composeBody.trim() }),
        }).then(r => r.json());
        setSendResult(res.success ? { ok: true, msg: 'WhatsApp message sent' } : { ok: false, msg: res.error ?? 'Failed' });
      } else {
        const res = await fetch(`/api/leads/${selected.lead_id}/send-email-direct`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ subject: composeSubject.trim(), body: composeBody.trim() }),
        }).then(r => r.json());
        setSendResult(res.success ? { ok: true, msg: res.sent ? 'Email sent via Gmail' : 'Logged (Gmail not connected)' } : { ok: false, msg: res.error ?? 'Failed' });
      }
      setComposeBody('');
      setComposeSubject('');
      // Refresh thread
      const data = await fetch(`/api/leads/${selected.lead_id}`).then(r => r.json());
      if (data?.conversations) {
        const sorted = [...data.conversations].sort((a: ConvMessage, b: ConvMessage) => {
          const td = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
          return td !== 0 ? td : a.id - b.id;
        });
        setThreadConvs(sorted);
        // Update lead summary counts
        const waCount = sorted.filter((c: ConvMessage) => c.channel === 'whatsapp').length;
        const emailCount = sorted.filter((c: ConvMessage) => c.channel === 'email').length;
        setSelected(prev => prev ? { ...prev, wa_count: waCount, email_count: emailCount } : null);
      }
      await loadAll();
      setTimeout(() => threadBottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    } catch {
      setSendResult({ ok: false, msg: 'Network error' });
    }
    setSending(false);
    setTimeout(() => setSendResult(null), 3000);
  }

  const filteredLeads = leads.filter(l =>
    !search ||
    l.lead_name.toLowerCase().includes(search.toLowerCase()) ||
    l.lead_company.toLowerCase().includes(search.toLowerCase())
  );

  const filteredThread = channelFilter === 'all'
    ? threadConvs
    : threadConvs.filter(c => c.channel === channelFilter);

  const totalMsgs = selected
    ? (channelFilter === 'all' ? threadConvs.length : filteredThread.length)
    : 0;

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">

      {/* Left — Lead list */}
      <div className="w-80 bg-white border-r border-gray-100 flex flex-col shrink-0">
        {/* Header */}
        <div className="px-4 py-4 border-b border-gray-100">
          <h1 className="text-sm font-bold text-gray-900 mb-3">Conversations</h1>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search leads..."
            className="w-full px-3 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-400 bg-gray-50"
          />
        </div>

        {/* Lead list */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex justify-center py-12">
              <svg className="animate-spin w-5 h-5 text-gray-300" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            </div>
          ) : filteredLeads.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-10">
              {search ? 'No matches found.' : 'No conversations yet.'}
            </p>
          ) : filteredLeads.map(lead => {
            const isActive = selected?.lead_id === lead.lead_id;
            const color = AVATAR_COLORS[lead.lead_id % AVATAR_COLORS.length];
            const preview = lead.latest_message.replace(/\n/g, ' ').slice(0, 60);
            return (
              <button
                key={lead.lead_id}
                onClick={() => selectLead(lead)}
                className={`w-full text-left px-4 py-3.5 border-b border-gray-50 transition-colors ${isActive ? 'bg-violet-50 border-l-2 border-l-violet-500' : 'hover:bg-gray-50'}`}
              >
                <div className="flex items-start gap-3">
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${color}`}>
                    {initials(lead.lead_name)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1 mb-0.5">
                      <p className={`text-xs font-semibold truncate ${isActive ? 'text-violet-900' : 'text-gray-800'}`}>
                        {lead.lead_name}
                      </p>
                      <span className="text-[10px] text-gray-400 shrink-0">{fmt(lead.latest_at)}</span>
                    </div>
                    <p className="text-[10px] text-gray-500 truncate mb-1">{lead.lead_company}</p>
                    <p className="text-[10px] text-gray-400 truncate leading-relaxed">
                      {lead.latest_direction === 'inbound' ? '← ' : '→ '}{preview}
                    </p>
                    <div className="flex items-center gap-1.5 mt-1.5">
                      {lead.email_count > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-[9px] px-1.5 py-0.5 bg-blue-50 text-blue-600 rounded-full">
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="w-2.5 h-2.5">
                            <path d="M2.5 3A1.5 1.5 0 0 0 1 4.5v.793c.026.009.051.02.076.032L7.674 8.51c.206.1.446.1.652 0l6.598-3.185A.755.755 0 0 1 15 5.293V4.5A1.5 1.5 0 0 0 13.5 3h-11Z" />
                            <path d="M15 6.954 8.978 9.86a2.25 2.25 0 0 1-1.956 0L1 6.954V11.5A1.5 1.5 0 0 0 2.5 13h11a1.5 1.5 0 0 0 1.5-1.5V6.954Z" />
                          </svg>
                          {lead.email_count}
                        </span>
                      )}
                      {lead.wa_count > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-[9px] px-1.5 py-0.5 bg-green-50 text-green-600 rounded-full">
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="w-2.5 h-2.5">
                            <path fillRule="evenodd" d="M8 2C4.262 2 1 4.57 1 8c0 1.86.938 3.49 2.385 4.593L2.5 14.5l2.184-.727A7.45 7.45 0 0 0 8 14c3.738 0 7-2.57 7-6s-3.262-6-7-6Zm0 10.5a5.45 5.45 0 0 1-2.16-.445l-.39-.185-1.617.539.296-1.584-.248-.343C2.784 9.86 2.5 8.96 2.5 8c0-2.79 2.57-4.5 5.5-4.5S13.5 5.21 13.5 8s-2.57 4.5-5.5 4.5Z" clipRule="evenodd" />
                          </svg>
                          {lead.wa_count}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="px-4 py-3 border-t border-gray-100">
          <p className="text-[10px] text-gray-400 text-center">{leads.length} lead{leads.length !== 1 ? 's' : ''} · {allConvs.length} messages total</p>
        </div>
      </div>

      {/* Right — Thread */}
      {!selected ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="w-14 h-14 bg-violet-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-7 h-7 text-violet-500">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
              </svg>
            </div>
            <p className="text-sm font-medium text-gray-500">Select a lead to view their conversation</p>
            <p className="text-xs text-gray-400 mt-1">Email and WhatsApp messages in one thread</p>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Thread header */}
          <div className="bg-white border-b border-gray-100 px-6 py-4 shrink-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold ${AVATAR_COLORS[selected.lead_id % AVATAR_COLORS.length]}`}>
                  {initials(selected.lead_name)}
                </div>
                <div>
                  <p className="text-sm font-bold text-gray-900">{selected.lead_name}</p>
                  <p className="text-xs text-gray-500">{selected.lead_company} · {selected.lead_email}</p>
                </div>
              </div>
              {/* Channel filter */}
              <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
                {(['all', 'email', 'whatsapp'] as const).map(f => (
                  <button
                    key={f}
                    onClick={() => setChannelFilter(f)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                      channelFilter === f
                        ? f === 'email' ? 'bg-blue-600 text-white shadow-sm'
                          : f === 'whatsapp' ? 'bg-green-600 text-white shadow-sm'
                          : 'bg-white text-gray-700 shadow-sm'
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    {f === 'all' ? `All (${threadConvs.length})` : f === 'email' ? `✉ Email (${selected.email_count})` : `💬 WhatsApp (${selected.wa_count})`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Message thread */}
          <div className="flex-1 overflow-y-auto px-6 py-4">
            {threadLoading ? (
              <div className="flex justify-center py-12">
                <svg className="animate-spin w-5 h-5 text-gray-300" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              </div>
            ) : filteredThread.length === 0 ? (
              <p className="text-center text-xs text-gray-400 py-10">No {channelFilter === 'all' ? '' : channelFilter} messages yet.</p>
            ) : (
              <div className="space-y-3 max-w-3xl mx-auto">
                {filteredThread.map((msg, i) => {
                  const isOutbound = msg.direction === 'outbound';
                  const isEmail = msg.channel === 'email';
                  const prevMsg = filteredThread[i - 1];
                  const showDateSep = !prevMsg || new Date(msg.created_at).toDateString() !== new Date(prevMsg.created_at).toDateString();

                  return (
                    <div key={msg.id}>
                      {showDateSep && (
                        <div className="flex items-center gap-3 my-4">
                          <div className="flex-1 h-px bg-gray-100" />
                          <span className="text-[10px] text-gray-400 shrink-0">{fmtFull(msg.created_at).split(',')[0]}</span>
                          <div className="flex-1 h-px bg-gray-100" />
                        </div>
                      )}

                      {isEmail ? (
                        /* Email message — card style */
                        <div className={`flex ${isOutbound ? 'justify-start' : 'justify-end'}`}>
                          <div className={`max-w-[78%] rounded-xl border shadow-sm overflow-hidden ${isOutbound ? 'bg-white border-blue-100' : 'bg-blue-50 border-blue-200'}`}>
                            {/* Email header bar */}
                            <div className={`flex items-center gap-2 px-4 py-2 border-b ${isOutbound ? 'bg-blue-50 border-blue-100' : 'bg-blue-100 border-blue-200'}`}>
                              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="w-3 h-3 text-blue-500 shrink-0">
                                <path d="M2.5 3A1.5 1.5 0 0 0 1 4.5v.793c.026.009.051.02.076.032L7.674 8.51c.206.1.446.1.652 0l6.598-3.185A.755.755 0 0 1 15 5.293V4.5A1.5 1.5 0 0 0 13.5 3h-11Z" />
                                <path d="M15 6.954 8.978 9.86a2.25 2.25 0 0 1-1.956 0L1 6.954V11.5A1.5 1.5 0 0 0 2.5 13h11a1.5 1.5 0 0 0 1.5-1.5V6.954Z" />
                              </svg>
                              <span className="text-[10px] font-semibold text-blue-700">{isOutbound ? 'PatternLab → Lead' : 'Lead → PatternLab'}</span>
                              <span className="ml-auto text-[9px] text-blue-400">{fmtFull(msg.created_at)}</span>
                            </div>
                            {/* Subject */}
                            {msg.subject && (
                              <div className="px-4 pt-3 pb-1">
                                <p className="text-xs font-semibold text-gray-800">{msg.subject}</p>
                              </div>
                            )}
                            {/* Body */}
                            <div className="px-4 py-3">
                              <p className="text-xs text-gray-700 leading-relaxed whitespace-pre-wrap">{msg.message}</p>
                            </div>
                          </div>
                        </div>
                      ) : (
                        /* WhatsApp message — bubble style */
                        <div className={`flex ${isOutbound ? 'justify-start' : 'justify-end'}`}>
                          {isOutbound && (
                            <div className="w-6 h-6 rounded-full bg-green-100 flex items-center justify-center mr-2 mt-1 shrink-0">
                              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="w-3.5 h-3.5 text-green-600">
                                <path fillRule="evenodd" d="M8 2C4.262 2 1 4.57 1 8c0 1.86.938 3.49 2.385 4.593L2.5 14.5l2.184-.727A7.45 7.45 0 0 0 8 14c3.738 0 7-2.57 7-6s-3.262-6-7-6Z" clipRule="evenodd" />
                              </svg>
                            </div>
                          )}
                          <div className={`max-w-[72%] rounded-2xl px-4 py-2.5 shadow-sm ${
                            isOutbound
                              ? 'bg-white border border-gray-100 text-gray-800 rounded-tl-sm'
                              : 'bg-green-500 text-white rounded-tr-sm'
                          }`}>
                            <p className="text-xs leading-relaxed whitespace-pre-wrap">{msg.message}</p>
                            <p className={`text-[9px] mt-1 text-right ${isOutbound ? 'text-gray-400' : 'text-green-100'}`}>
                              {fmtFull(msg.created_at)}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            <div ref={threadBottomRef} />
          </div>

          {/* Compose panel */}
          <div className="bg-white border-t border-gray-200 shrink-0">
            {/* Channel tabs + AI button */}
            <div className="flex border-b border-gray-100">
              <button
                onClick={() => { setComposeChannel('whatsapp'); setComposeBody(''); setSendResult(null); setSuggestions([]); }}
                className={`flex items-center gap-2 px-5 py-3 text-xs font-semibold border-b-2 transition-colors ${composeChannel === 'whatsapp' ? 'border-green-500 text-green-700 bg-green-50' : 'border-transparent text-gray-400 hover:text-gray-600'}`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="w-3.5 h-3.5">
                  <path fillRule="evenodd" d="M8 2C4.262 2 1 4.57 1 8c0 1.86.938 3.49 2.385 4.593L2.5 14.5l2.184-.727A7.45 7.45 0 0 0 8 14c3.738 0 7-2.57 7-6s-3.262-6-7-6Z" clipRule="evenodd" />
                </svg>
                WhatsApp
              </button>
              <button
                onClick={() => { setComposeChannel('email'); setComposeBody(''); setSendResult(null); setSuggestions([]); }}
                className={`flex items-center gap-2 px-5 py-3 text-xs font-semibold border-b-2 transition-colors ${composeChannel === 'email' ? 'border-blue-500 text-blue-700 bg-blue-50' : 'border-transparent text-gray-400 hover:text-gray-600'}`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="w-3.5 h-3.5">
                  <path d="M2.5 3A1.5 1.5 0 0 0 1 4.5v.793c.026.009.051.02.076.032L7.674 8.51c.206.1.446.1.652 0l6.598-3.185A.755.755 0 0 1 15 5.293V4.5A1.5 1.5 0 0 0 13.5 3h-11Z" />
                  <path d="M15 6.954 8.978 9.86a2.25 2.25 0 0 1-1.956 0L1 6.954V11.5A1.5 1.5 0 0 0 2.5 13h11a1.5 1.5 0 0 0 1.5-1.5V6.954Z" />
                </svg>
                Email
              </button>
              <div className="flex-1" />
              {/* AI Suggest Reply button */}
              <button
                onClick={async () => {
                  if (!selected) return;
                  setLoadingSuggestions(true);
                  setSuggestions([]);
                  const res = await fetch(`/api/agents/suggest-reply/${selected.lead_id}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ channel: composeChannel }),
                  }).then(r => r.json());
                  setSuggestions(res.replies ?? []);
                  setLoadingSuggestions(false);
                }}
                disabled={loadingSuggestions}
                className="flex items-center gap-1.5 px-3 my-1.5 mr-2 rounded-lg text-xs font-semibold bg-violet-50 text-violet-700 border border-violet-200 hover:bg-violet-100 disabled:opacity-60 transition-colors"
                title="Ask AI to suggest replies based on this conversation"
              >
                {loadingSuggestions ? (
                  <svg className="animate-spin w-3 h-3" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>
                ) : (
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3 h-3">
                    <path d="M10 1a6 6 0 0 1 5.928 5.042A4.5 4.5 0 0 1 14.5 15H5a4 4 0 0 1-.679-7.945A6 6 0 0 1 10 1Z" />
                  </svg>
                )}
                {loadingSuggestions ? 'Thinking…' : '✨ Suggest Reply'}
              </button>
              <div className="flex items-center px-4 text-[10px] text-gray-400 border-l border-gray-100">
                To: <span className="ml-1 font-medium text-gray-600">
                  {composeChannel === 'whatsapp' ? selected.phone || selected.lead_email : selected.lead_email}
                </span>
              </div>
            </div>

            {/* AI suggestions */}
            {suggestions.length > 0 && (
              <div className="px-4 pt-3 space-y-1.5 border-b border-gray-100 pb-3">
                <p className="text-[10px] font-bold uppercase tracking-widest text-violet-500 mb-2">✨ AI Suggestions — click to use</p>
                {suggestions.map((s, i) => (
                  <button
                    key={i}
                    onClick={() => { setComposeBody(s); setSuggestions([]); }}
                    className="w-full text-left px-3 py-2 bg-violet-50 border border-violet-100 rounded-xl text-xs text-gray-700 hover:bg-violet-100 hover:border-violet-300 transition-colors line-clamp-2 leading-relaxed"
                  >
                    <span className="font-semibold text-violet-600 mr-1.5">{i + 1}.</span>{s}
                  </button>
                ))}
                <button onClick={() => setSuggestions([])} className="text-[10px] text-gray-400 hover:text-gray-600 mt-1">
                  Dismiss
                </button>
              </div>
            )}

            {/* Compose body */}
            <div className="px-4 pt-3 pb-4 space-y-2">
              {composeChannel === 'email' && (
                <input
                  value={composeSubject}
                  onChange={e => setComposeSubject(e.target.value)}
                  placeholder="Subject line..."
                  className="w-full px-3 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 bg-gray-50"
                />
              )}
              <div className="flex gap-2 items-end">
                <textarea
                  value={composeBody}
                  onChange={e => setComposeBody(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && !e.shiftKey && composeChannel === 'whatsapp') {
                      e.preventDefault();
                      sendMessage();
                    }
                  }}
                  placeholder={composeChannel === 'whatsapp' ? 'Type a WhatsApp message… (Enter to send)' : 'Type your email body… (Shift+Enter for new line)'}
                  rows={composeChannel === 'whatsapp' ? 2 : 4}
                  className={`flex-1 px-3 py-2 text-xs border rounded-lg focus:outline-none resize-none bg-gray-50 ${composeChannel === 'whatsapp' ? 'border-gray-200 focus:ring-2 focus:ring-green-400' : 'border-gray-200 focus:ring-2 focus:ring-blue-400'}`}
                />
                <button
                  onClick={sendMessage}
                  disabled={sending || (composeChannel === 'whatsapp' ? !composeBody.trim() : !composeSubject.trim() || !composeBody.trim())}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold text-white transition-colors disabled:opacity-40 shrink-0 ${composeChannel === 'whatsapp' ? 'bg-green-600 hover:bg-green-700' : 'bg-blue-600 hover:bg-blue-700'}`}
                >
                  {sending ? (
                    <svg className="animate-spin w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                      <path d="M3.105 2.289a.75.75 0 00-.826.95l1.414 4.925A1.5 1.5 0 005.135 9.25h6.115a.75.75 0 010 1.5H5.135a1.5 1.5 0 00-1.442 1.086l-1.414 4.926a.75.75 0 00.826.95 28.896 28.896 0 0015.293-7.154.75.75 0 000-1.115A28.897 28.897 0 003.105 2.289z" />
                    </svg>
                  )}
                </button>
              </div>
              {sendResult && (
                <p className={`text-[10px] font-medium ${sendResult.ok ? 'text-green-600' : 'text-red-500'}`}>
                  {sendResult.ok ? '✓' : '✗'} {sendResult.msg}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
