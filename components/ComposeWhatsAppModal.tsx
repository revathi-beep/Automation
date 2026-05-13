'use client';
import { useState } from 'react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSent: () => void;
  leadId: number;
  leadName: string;
  leadPhone: string;
}

const PRESETS = [
  {
    label: 'Intro',
    body: (name: string) =>
      `Hi ${name}, I'm reaching out from PatternLab. We help companies automate their sales workflow and 3x qualified pipeline.\n\nWould you be open to a quick 15-minute chat?\n\nReply YES to learn more or DEMO to book a call.`,
  },
  {
    label: 'Follow-up',
    body: (name: string) =>
      `Hi ${name}, just following up on my previous message. Is now a good time to connect?\n\nHappy to show you how PatternLab can help — it only takes 15 minutes.`,
  },
  {
    label: 'Demo Reminder',
    body: (name: string) =>
      `Hi ${name}, a quick reminder about your upcoming demo with PatternLab. Looking forward to showing you what we can do!\n\nReply if you need to reschedule.`,
  },
];

export default function ComposeWhatsAppModal({ isOpen, onClose, onSent, leadId, leadName, leadPhone }: Props) {
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  function reset() { setMessage(''); setError(''); }
  function close() { reset(); onClose(); }

  async function send() {
    if (!message.trim()) { setError('Message cannot be empty.'); return; }
    setSending(true); setError('');
    try {
      const res = await fetch(`/api/leads/${leadId}/send-whatsapp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: message.trim() }),
      });
      if (!res.ok) throw new Error();
      reset(); onSent(); onClose();
    } catch { setError('Failed to send. Please try again.'); }
    finally { setSending(false); }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[55] p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[85vh] flex flex-col">

        <div className="flex items-start justify-between px-6 py-4 border-b border-gray-100 shrink-0">
          <div>
            <h2 className="text-base font-semibold text-gray-900">New WhatsApp Message</h2>
            <p className="text-xs text-gray-500 mt-0.5">To: {leadName} · {leadPhone}</p>
          </div>
          <button onClick={close} className="text-gray-400 hover:text-gray-600 mt-0.5">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {error && <div className="bg-red-50 text-red-700 text-sm px-4 py-3 rounded-lg border border-red-200">{error}</div>}

          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Quick Presets</p>
            <div className="flex gap-2 flex-wrap">
              {PRESETS.map(p => (
                <button
                  key={p.label}
                  onClick={() => setMessage(p.body(leadName))}
                  className="px-3 py-1 border border-gray-200 rounded-lg text-xs text-gray-600 hover:border-green-400 hover:text-green-700 hover:bg-green-50 transition-colors"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Message *</label>
            <textarea
              value={message}
              onChange={e => setMessage(e.target.value)}
              rows={8}
              placeholder={`Hi ${leadName},\n\n`}
              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-500 resize-none leading-relaxed"
            />
            <p className="text-xs text-gray-400 mt-1 text-right">{message.length} chars</p>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-gray-100 shrink-0 flex items-center gap-3">
          <button onClick={close} disabled={sending} className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 disabled:opacity-50 transition-colors">
            Cancel
          </button>
          <button
            onClick={send}
            disabled={sending || !message.trim()}
            className="ml-auto px-6 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50 transition-colors flex items-center gap-2"
          >
            {sending ? (
              <><svg className="animate-spin w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>Sending...</>
            ) : (
              <><svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M8.625 9.75a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375m-13.5 3.01c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.14 1.14 0 01.778-.332 48.294 48.294 0 005.83-.498c1.585-.233 2.708-1.626 2.708-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" /></svg>Send WhatsApp</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
