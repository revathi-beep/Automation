'use client';
import { useEffect, useState } from 'react';

export default function GmailSettingsPage() {
  const [connected, setConnected]   = useState<boolean | null>(null);
  const [checking,  setChecking]    = useState(false);
  const [result,    setResult]      = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/auth/gmail/status').then(r => r.json()).then(d => setConnected(d.connected));
  }, []);

  const checkReplies = async () => {
    setChecking(true); setResult(null);
    try {
      const res  = await fetch('/api/email/check-replies', { method: 'POST' });
      const data = await res.json();
      if (data.error) setResult(`Error: ${data.error}`);
      else setResult(`Checked ${data.checked} emails — ${data.updated.length} lead(s) moved to Replied.`);
    } finally { setChecking(false); }
  };

  return (
    <div className="p-8 max-w-xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-1">Gmail Integration</h1>
      <p className="text-gray-500 text-sm mb-8">Connect your Gmail account to send emails and auto-detect replies.</p>

      {/* Connection status */}
      <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-6 mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${connected ? 'bg-green-100' : 'bg-gray-100'}`}>
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className={`w-5 h-5 ${connected ? 'text-green-600' : 'text-gray-400'}`}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"/>
              </svg>
            </div>
            <div>
              <p className="font-semibold text-gray-900 text-sm">Gmail Account</p>
              <p className="text-xs text-gray-500">{process.env.NEXT_PUBLIC_GMAIL_SENDER ?? 'rekhachembeti12@gmail.com'}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {connected === null ? (
              <span className="text-xs text-gray-400">Checking…</span>
            ) : connected ? (
              <span className="flex items-center gap-1.5 text-xs font-semibold text-green-700 bg-green-100 px-3 py-1.5 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block"/>Connected
              </span>
            ) : (
              <a href="/api/auth/gmail"
                className="bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold px-4 py-2 rounded-xl transition-colors">
                Connect Gmail
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Actions */}
      {connected && (
        <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-6 space-y-4">
          <h2 className="font-semibold text-gray-900 text-sm">Actions</h2>

          <div className="flex items-center justify-between py-3 border-b border-gray-50">
            <div>
              <p className="text-sm font-medium text-gray-900">Check for Replies</p>
              <p className="text-xs text-gray-400 mt-0.5">Scans inbox for replies from email_sent leads and moves them to Replied.</p>
            </div>
            <button onClick={checkReplies} disabled={checking}
              className="bg-white hover:bg-gray-100 disabled:opacity-50 text-gray-900 text-sm font-semibold px-4 py-2 rounded-xl border border-gray-200 transition-colors shrink-0 ml-4">
              {checking ? 'Checking…' : 'Run now'}
            </button>
          </div>

          {result && (
            <p className={`text-sm px-4 py-3 rounded-xl ${result.startsWith('Error') ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
              {result}
            </p>
          )}

          <p className="text-xs text-gray-400">
            Tip: bookmark <code className="bg-gray-100 px-1 rounded">/settings/gmail</code> and click "Run now" periodically — or I can add automatic polling later.
          </p>
        </div>
      )}

      {/* How it works */}
      <div className="mt-6 bg-gray-50 border border-gray-100 rounded-2xl p-5">
        <h3 className="font-semibold text-gray-700 text-sm mb-3">How it works</h3>
        <ol className="space-y-2 text-xs text-gray-500 list-decimal list-inside">
          <li>Approve an email draft on the <strong className="text-gray-700">Email Drafts</strong> page — a Send button will appear</li>
          <li>Click Send — the email is sent from your Gmail account</li>
          <li>Lead stage automatically moves to <strong className="text-gray-700">Email Sent</strong></li>
          <li>Click "Run now" here to scan for replies — matched leads move to <strong className="text-gray-700">Replied</strong></li>
        </ol>
      </div>
    </div>
  );
}
