'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

interface IntegrationStatus {
  gmail: { configured: boolean; sender: string; clientIdSet: boolean; clientSecretSet: boolean };
  whatsapp: { configured: boolean; phoneNumberIdSet: boolean; accessTokenSet: boolean; webhookSecretSet: boolean };
  ai: { configured: boolean; provider: string; keySet: boolean };
  calendly: { configured: boolean; url: string };
  webhook: { appUrl: string; isPublic: boolean; whatsappWebhookUrl: string };
}

/* ── tiny reusable atoms ── */

function StatusBadge({ ok, label }: { ok: boolean; label?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${ok ? 'bg-green-100 text-green-700 border border-green-300' : 'bg-red-100 text-red-600 border border-red-300'}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${ok ? 'bg-green-400' : 'bg-red-400'}`} />
      {label ?? (ok ? 'Connected' : 'Not connected')}
    </span>
  );
}

function CheckItem({ done, text }: { done: boolean; text: string }) {
  return (
    <div className="flex items-start gap-2 text-sm">
      <span className={`mt-0.5 flex-shrink-0 w-4 h-4 rounded-full flex items-center justify-center text-xs font-bold ${done ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-500'}`}>
        {done ? '✓' : '○'}
      </span>
      <span className={done ? 'text-gray-600' : 'text-gray-500'}>{text}</span>
    </div>
  );
}

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={(e) => { e.stopPropagation(); navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
      className="text-xs px-2 py-0.5 bg-gray-100 hover:bg-gray-200 rounded text-gray-600 transition-colors shrink-0"
    >
      {copied ? '✓ Copied' : 'Copy'}
    </button>
  );
}

function Steps({ children }: { children: React.ReactNode }) {
  return <div className="divide-y divide-gray-200">{children}</div>;
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3 py-4 first:pt-0 last:pb-0">
      <div className="flex-shrink-0 w-6 h-6 rounded-full bg-violet-600 flex items-center justify-center text-xs font-bold text-white mt-0.5">{n}</div>
      <div className="flex-1">
        <p className="text-sm font-semibold text-gray-900 mb-1.5">{title}</p>
        <div className="space-y-1.5 text-sm text-gray-500">{children}</div>
      </div>
    </div>
  );
}

function Card({ icon, title, subtitle, status, children }: {
  icon: string; title: string; subtitle: string; status: React.ReactNode; children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <button
        type="button"
        className="w-full flex items-center gap-4 p-5 text-left hover:bg-gray-50 transition-colors"
        onClick={() => setOpen(v => !v)}
      >
        <div className="w-11 h-11 rounded-xl bg-gray-100 flex items-center justify-center text-xl flex-shrink-0">{icon}</div>
        <div className="flex-1 min-w-0">
          <h3 className="text-gray-900 font-semibold text-sm">{title}</h3>
          <p className="text-gray-500 text-xs mt-0.5">{subtitle}</p>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          {status}
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor"
            className={`w-4 h-4 text-gray-500 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}>
            <path fillRule="evenodd" d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
          </svg>
        </div>
      </button>
      {open && (
        <div className="px-5 pb-6 border-t border-gray-200 pt-5 space-y-5">
          {children}
        </div>
      )}
    </div>
  );
}

/* ── editable env-var field ── */

function EnvField({
  envKey, label, placeholder, secret = false, hint, onSaved,
}: {
  envKey: string; label: string; placeholder: string; secret?: boolean; hint?: string; onSaved?: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  async function save() {
    if (!val.trim()) return;
    setSaving(true);
    setError('');
    try {
      const res = await fetch('/api/integrations/update', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: envKey, value: val.trim() }),
      });
      if (!res.ok) throw new Error('Save failed');
      setSaved(true);
      setEditing(false);
      setTimeout(() => setSaved(false), 3000);
      onSaved?.();
    } catch {
      setError('Could not save — check server logs.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-gray-400 uppercase tracking-wide">{label}</label>
        {!editing && (
          <button
            onClick={() => { setEditing(true); setSaved(false); }}
            className="text-xs text-violet-400 hover:text-violet-300 transition-colors"
          >
            Edit
          </button>
        )}
      </div>

      {editing ? (
        <div className="space-y-2">
          <input
            autoFocus
            type={secret ? 'password' : 'text'}
            value={val}
            onChange={e => setVal(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') save(); if (e.key === 'Escape') setEditing(false); }}
            placeholder={placeholder}
            className="w-full bg-white border border-gray-300 focus:border-violet-500 rounded-lg px-3 py-2 text-sm text-gray-900 placeholder-gray-400 outline-none transition-colors font-mono"
          />
          <div className="flex items-center gap-2">
            <button
              onClick={save}
              disabled={saving || !val.trim()}
              className="px-3 py-1.5 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 rounded-lg text-xs text-white font-medium transition-colors"
            >
              {saving ? 'Saving…' : 'Save'}
            </button>
            <button
              onClick={() => { setEditing(false); setVal(''); setError(''); }}
              className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-lg text-xs text-gray-600 transition-colors"
            >
              Cancel
            </button>
            {hint && <span className="text-xs text-gray-600">{hint}</span>}
          </div>
          {error && <p className="text-xs text-red-400">{error}</p>}
        </div>
      ) : (
        <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
          {saved ? (
            <span className="text-xs text-green-600 flex-1">✓ Saved — restart server to apply</span>
          ) : (
            <span className="text-xs text-gray-400 flex-1 font-mono">{secret ? '••••••••••••••••' : placeholder}</span>
          )}
        </div>
      )}
    </div>
  );
}

/* ── main page ── */

export default function IntegrationsPage() {
  const [status, setStatus] = useState<IntegrationStatus | null>(null);

  function reload() {
    fetch('/api/integrations/status').then(r => r.json()).then(setStatus).catch(() => {});
  }

  useEffect(() => { reload(); }, []);

  if (!status) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500 text-sm animate-pulse">
        Checking integration status…
      </div>
    );
  }

  const webhookUrl = status.webhook.whatsappWebhookUrl;
  const integrations = [
    { label: 'Gmail', ok: status.gmail.configured },
    { label: 'WhatsApp', ok: status.whatsapp.configured },
    { label: 'AI Agents', ok: status.ai.configured },
    { label: 'Calendly', ok: status.calendly.configured },
  ];
  const totalConfigured = integrations.filter(i => i.ok).length;

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Integrations</h1>
        <p className="text-gray-500 mt-1 text-sm">Connect all services to enable full real-time automation.</p>
      </div>

      {/* Progress */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-semibold text-gray-900">{totalConfigured} / {integrations.length} connected</span>
          <span className="text-xs text-gray-500">
            {totalConfigured === integrations.length ? '🟢 All systems go' : '⚠️ Setup required'}
          </span>
        </div>
        <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
          <div className="h-full bg-violet-600 rounded-full transition-all duration-500"
            style={{ width: `${(totalConfigured / integrations.length) * 100}%` }} />
        </div>
        <div className="grid grid-cols-4 gap-2 mt-4">
          {integrations.map(item => (
            <div key={item.label} className={`flex items-center justify-center gap-1.5 p-2 rounded-lg text-xs font-medium ${item.ok ? 'bg-green-100 text-green-700' : 'bg-gray-50 text-gray-500'}`}>
              <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${item.ok ? 'bg-green-500' : 'bg-gray-400'}`} />
              {item.label}
            </div>
          ))}
        </div>
      </div>

      {/* ── Gmail ── */}
      <Card icon="📧" title="Gmail / Email" subtitle="Send cold emails, automated sequences, and receive replies" status={<StatusBadge ok={status.gmail.configured} />}>
        <div className="space-y-2 p-3 bg-gray-50 rounded-lg">
          <CheckItem done={status.gmail.clientIdSet} text="Google Client ID set in .env.local" />
          <CheckItem done={status.gmail.clientSecretSet} text="Google Client Secret set in .env.local" />
          <CheckItem done={status.gmail.configured} text="Gmail OAuth completed — access token stored" />
        </div>

        <Steps>
          <Step n={1} title="Create a Google Cloud Project">
            <p>Go to <strong className="text-gray-700">console.cloud.google.com</strong> → Create a new project (e.g. &quot;PatternLab Automation&quot;)</p>
          </Step>
          <Step n={2} title="Enable Gmail API">
            <p>APIs &amp; Services → Library → search <strong className="text-gray-700">Gmail API</strong> → Enable.</p>
          </Step>
          <Step n={3} title="Configure OAuth Consent Screen">
            <p>APIs &amp; Services → OAuth consent screen → <strong className="text-gray-700">External</strong> → add scopes:</p>
            <div className="flex gap-2 mt-1">
              <code className="bg-gray-100 px-2 py-0.5 rounded text-violet-600 text-xs">gmail.send</code>
              <code className="bg-gray-100 px-2 py-0.5 rounded text-violet-600 text-xs">gmail.readonly</code>
            </div>
          </Step>
          <Step n={4} title="Create OAuth Credentials">
            <p>Credentials → Create → OAuth Client ID → <strong className="text-gray-700">Web Application</strong></p>
            <p className="mt-1">Authorized redirect URI:</p>
            <div className="flex items-center mt-1 bg-gray-50 border border-gray-200 rounded px-2 py-1.5 gap-2 flex-wrap">
              <code className="text-violet-600 text-xs break-all flex-1">{status.webhook.appUrl}/api/auth/gmail/callback</code>
              <CopyButton value={`${status.webhook.appUrl}/api/auth/gmail/callback`} />
            </div>
          </Step>
          <Step n={5} title="Add credentials to .env.local">
            <pre className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-xs text-green-700 overflow-x-auto leading-relaxed">{`GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-your-secret
GMAIL_SENDER=your-email@gmail.com
NEXT_PUBLIC_GMAIL_SENDER=your-email@gmail.com`}</pre>
          </Step>
          <Step n={6} title="Complete OAuth in the dashboard">
            <p>Restart the server, then click below to connect your Gmail account.</p>
            <Link href="/settings/gmail" className="inline-flex items-center gap-1.5 mt-2 px-3 py-1.5 bg-violet-600 hover:bg-violet-700 rounded-lg text-white text-xs font-medium transition-colors">
              Connect Gmail →
            </Link>
          </Step>
        </Steps>

        {status.gmail.configured && status.gmail.sender && (
          <div className="p-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-700">
            ✓ Connected as <strong>{status.gmail.sender}</strong>
          </div>
        )}
      </Card>

      {/* ── WhatsApp ── */}
      <Card icon="💬" title="WhatsApp Business API" subtitle="Send and receive WhatsApp messages, run automated conversation flows" status={<StatusBadge ok={status.whatsapp.configured} />}>
        <div className="space-y-2 p-3 bg-gray-50 rounded-lg">
          <CheckItem done={status.whatsapp.phoneNumberIdSet} text="WA_PHONE_NUMBER_ID set" />
          <CheckItem done={status.whatsapp.accessTokenSet} text="WA_ACCESS_TOKEN set" />
          <CheckItem done={status.whatsapp.webhookSecretSet} text="WA_WEBHOOK_SECRET set" />
          <CheckItem done={status.webhook.isPublic} text="APP_URL is a public HTTPS URL" />
        </div>

        {/* Editable fields */}
        <div className="space-y-4 p-4 bg-gray-50 rounded-xl border border-gray-200">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Credentials</p>
          <EnvField
            envKey="WA_PHONE_NUMBER_ID"
            label="Phone Number ID"
            placeholder="123456789012345"
            hint="From Meta → WhatsApp → API Setup"
            onSaved={reload}
          />
          <EnvField
            envKey="WA_ACCESS_TOKEN"
            label="Access Token"
            placeholder="EAAxxxxxxxxxxxxxxx"
            secret
            hint="Temporary (24h) or permanent System User token"
            onSaved={reload}
          />
          <EnvField
            envKey="WA_WEBHOOK_SECRET"
            label="Webhook Verify Token"
            placeholder="patternlab-verify"
            hint="Any string — must match what you set in Meta console"
            onSaved={reload}
          />
        </div>

        <Steps>
          <Step n={1} title="Create a Meta Developer Account">
            <p><strong className="text-gray-700">developers.facebook.com</strong> → log in → Get Started.</p>
          </Step>
          <Step n={2} title="Create a Meta App">
            <p>My Apps → Create App → <strong className="text-gray-700">Business</strong> → enter name → Create.</p>
          </Step>
          <Step n={3} title="Add WhatsApp Product">
            <p>App dashboard → Add Product → <strong className="text-gray-700">WhatsApp</strong> → Set Up.</p>
          </Step>
          <Step n={4} title="Get Phone Number ID & Access Token">
            <p>WhatsApp → API Setup → copy <strong className="text-gray-700">Phone Number ID</strong> and <strong className="text-gray-700">Temporary access token</strong>. Paste them into the fields above.</p>
          </Step>
          <Step n={5} title="Configure the Webhook">
            <p>WhatsApp → Configuration → Webhook → Edit:</p>
            <div className="space-y-2 mt-2">
              <div>
                <p className="text-xs text-gray-500 mb-1">Callback URL</p>
                <div className="flex items-center bg-gray-50 border border-gray-200 rounded px-2 py-1.5 gap-2 flex-wrap">
                  <code className="text-violet-600 text-xs break-all flex-1">{webhookUrl}</code>
                  <CopyButton value={webhookUrl} />
                </div>
              </div>
              <div>
                <p className="text-xs text-gray-500 mb-1">Verify Token</p>
                <div className="flex items-center bg-gray-50 border border-gray-200 rounded px-2 py-1.5 gap-2">
                  <code className="text-violet-600 text-xs flex-1">patternlab-verify</code>
                  <CopyButton value="patternlab-verify" />
                </div>
              </div>
              <p className="text-xs text-gray-500">Subscribe to field: <code className="bg-gray-100 px-1 rounded text-violet-600">messages</code></p>
            </div>
            {!status.webhook.isPublic && (
              <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded text-yellow-700 text-xs leading-relaxed">
                <strong>⚠ Localhost detected.</strong> Meta requires a public HTTPS URL. Run{' '}
                <code className="bg-yellow-100 px-1 rounded">ngrok http 30001</code>, copy the HTTPS URL, then update APP_URL below.
              </div>
            )}
          </Step>
          <Step n={6} title="Restart & test">
            <p>Restart <code className="bg-gray-100 px-1 rounded text-violet-600 text-xs">npm run dev</code>, then send a WhatsApp message to your test number.</p>
          </Step>
        </Steps>
      </Card>

      {/* ── AI Agents ── */}
      <Card icon="🤖" title="AI Agents (Anthropic Claude)" subtitle="Lead research, email drafting, reply suggestions, and flow optimization" status={<StatusBadge ok={status.ai.configured} />}>
        <div className="space-y-2 p-3 bg-gray-50 rounded-lg">
          <CheckItem done={status.ai.keySet} text="ANTHROPIC_API_KEY is set (non-empty)" />
          <CheckItem done={status.ai.configured} text="API key is valid (not a placeholder)" />
        </div>

        <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Credentials</p>
          <EnvField
            envKey="ANTHROPIC_API_KEY"
            label="Anthropic API Key"
            placeholder="sk-ant-api03-xxxxxxxxxxxxx"
            secret
            hint="From console.anthropic.com → API Keys"
            onSaved={reload}
          />
        </div>

        <Steps>
          <Step n={1} title="Get an Anthropic API Key">
            <p>Go to <strong className="text-gray-700">console.anthropic.com</strong> → API Keys → Create Key. Paste it into the field above.</p>
            <p className="text-amber-600 text-xs mt-1">API keys are separate from your claude.ai subscription — you need to create one in the console.</p>
          </Step>
          <Step n={2} title="Restart & verify">
            <p>Restart the server, then test on the AI Agents page — click <em>Research Lead</em>. Should populate in ~10 seconds.</p>
            <Link href="/agents" className="inline-flex items-center gap-1.5 mt-2 px-3 py-1.5 bg-violet-600 hover:bg-violet-700 rounded-lg text-white text-xs font-medium transition-colors">
              Go to AI Agents →
            </Link>
          </Step>
        </Steps>

        <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg">
          <p className="text-xs font-semibold text-gray-700 mb-2">What the AI agents do</p>
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: '🔬 Lead Research', desc: 'Builds a persona profile for each lead' },
              { label: '✉️ Email Drafting', desc: 'Writes personalised cold emails' },
              { label: '💬 Reply Suggestions', desc: 'Suggests 3 replies for any conversation' },
              { label: '⚡ Flow Optimizer', desc: 'Rewrites WA flow node messages with AI' },
            ].map(a => (
              <div key={a.label} className="p-2 bg-white border border-gray-100 rounded text-xs">
                <p className="font-medium text-gray-800">{a.label}</p>
                <p className="text-gray-500 mt-0.5">{a.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </Card>

      {/* ── Calendly ── */}
      <Card icon="📅" title="Calendly / Demo Booking" subtitle="Booking link sent to leads who want to schedule a demo" status={<StatusBadge ok={status.calendly.configured} />}>
        <div className="space-y-2 p-3 bg-gray-50 rounded-lg">
          <CheckItem done={status.calendly.configured} text="DEMO_BOOKING_URL is a valid Calendly link" />
        </div>

        <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Booking Link</p>
          <EnvField
            envKey="DEMO_BOOKING_URL"
            label="Calendly URL"
            placeholder="https://calendly.com/your-name/demo-30min"
            hint="Paste your Calendly event share link"
            onSaved={reload}
          />
          {status.calendly.url && (
            <div className="flex items-center gap-2 mt-3 pt-3 border-t border-gray-200">
              <span className="text-xs text-gray-500 shrink-0">Current:</span>
              <code className="text-xs text-violet-600 flex-1 truncate">{status.calendly.url}</code>
              <CopyButton value={status.calendly.url} />
              <a href={status.calendly.url} target="_blank" rel="noopener noreferrer"
                className="text-xs text-gray-500 hover:text-gray-900 transition-colors shrink-0">Open ↗</a>
            </div>
          )}
        </div>

        <Steps>
          <Step n={1} title="Create a Calendly account">
            <p>Go to <strong className="text-gray-700">calendly.com</strong> → sign up → create an event type (e.g. &quot;PatternLab Demo — 30 min&quot;).</p>
          </Step>
          <Step n={2} title="Copy & paste your event link">
            <p>From the event type → copy the share link → paste it into the field above and click Save.</p>
          </Step>
        </Steps>
      </Card>

      {/* ── Webhook & Deployment ── */}
      <Card icon="🌐" title="Webhook & Deployment" subtitle="Required for WhatsApp to deliver messages to your server in real-time"
        status={<StatusBadge ok={status.webhook.isPublic} label={status.webhook.isPublic ? 'Public URL' : 'Localhost'} />}>
        <div className="space-y-2 p-3 bg-gray-50 rounded-lg">
          <CheckItem done={status.webhook.isPublic} text="APP_URL is a public HTTPS URL" />
          <CheckItem done={status.webhook.isPublic} text="WhatsApp webhook can reach your server" />
        </div>

        <div className="p-4 bg-gray-50 rounded-xl border border-gray-200">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">App URL</p>
          <EnvField
            envKey="APP_URL"
            label="APP_URL"
            placeholder="https://your-domain.com"
            hint="Must be HTTPS for WhatsApp webhook"
            onSaved={reload}
          />
          <div className="mt-3 pt-3 border-t border-gray-200">
            <p className="text-xs text-gray-500 mb-1">Current: <code className="text-violet-600">{status.webhook.appUrl}</code></p>
            <div className="flex items-center bg-gray-50 border border-gray-200 rounded px-2 py-1.5 gap-2 flex-wrap mt-2">
              <span className="text-xs text-gray-500 shrink-0">Webhook URL:</span>
              <code className="text-violet-600 text-xs break-all flex-1">{webhookUrl}</code>
              <CopyButton value={webhookUrl} />
            </div>
          </div>
        </div>

        <Steps>
          <Step n={1} title="Local dev — use ngrok">
            <p>Run: <code className="bg-gray-100 px-1 rounded text-violet-600 text-xs">ngrok http 30001</code></p>
            <p className="mt-1">Copy the HTTPS forwarding URL → paste it into the APP_URL field above.</p>
            <p className="text-amber-600 text-xs mt-1">ngrok free tier resets the URL on restart — update APP_URL and reconfigure the Meta webhook each time.</p>
          </Step>
          <Step n={2} title="Production — deploy to Vercel / Railway / VPS">
            <p>Deploy with a fixed domain. Set all env vars in your hosting dashboard. Your webhook URL will be stable.</p>
          </Step>
        </Steps>
      </Card>

      {/* Checklist */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
        <h3 className="text-white font-semibold mb-4">Full automation checklist</h3>
        <div className="space-y-2.5">
          <CheckItem done={status.gmail.configured} text="Gmail OAuth connected — email sending & reply detection works" />
          <CheckItem done={status.ai.configured} text="Anthropic API key set — AI research, drafting & suggestions work" />
          <CheckItem done={status.whatsapp.phoneNumberIdSet && status.whatsapp.accessTokenSet} text="WhatsApp Phone Number ID & Access Token set — outbound WA messages work" />
          <CheckItem done={status.webhook.isPublic} text="APP_URL is public HTTPS — WhatsApp can deliver incoming messages" />
          <CheckItem done={status.whatsapp.webhookSecretSet} text="WA_WEBHOOK_SECRET set — webhook verification is secure" />
          <CheckItem done={status.whatsapp.configured && status.webhook.isPublic} text="WhatsApp webhook configured in Meta Developer Console" />
          <CheckItem done={status.calendly.configured} text="Calendly booking URL set — demo links sent correctly in WA flow" />
        </div>
        <div className={`mt-4 p-3 rounded-lg text-sm ${totalConfigured === integrations.length && status.webhook.isPublic ? 'bg-green-900/20 border border-green-800 text-green-400' : 'bg-amber-900/20 border border-amber-800 text-amber-400'}`}>
          {totalConfigured === integrations.length && status.webhook.isPublic
            ? '🎉 All integrations active — your dashboard is fully live with real-time automation!'
            : `${integrations.length - totalConfigured} integration${integrations.length - totalConfigured === 1 ? '' : 's'} remaining. Gmail and AI work without a public URL; WhatsApp requires one.`}
        </div>
      </div>
    </div>
  );
}
