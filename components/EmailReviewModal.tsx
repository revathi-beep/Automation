'use client';
import { useState, useEffect, useRef } from 'react';
import { EmailDraft, EmailAttachment, CTAButton } from '@/lib/types';
import TemplateSelectorModal from '@/components/TemplateSelectorModal';

interface Props {
  draft: EmailDraft | null;
  isOpen: boolean;
  onClose: () => void;
  onAction: () => void;
}

const BUTTON_PRESETS = [
  { label: 'Book a Demo', url: 'https://calendly.com/patternlab/demo' },
  { label: 'View Pricing', url: 'https://patternlab.ai/pricing' },
  { label: 'Learn More', url: 'https://patternlab.ai' },
];

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function parseJson<T>(val: string | null | undefined, fallback: T): T {
  try { return JSON.parse(val || '[]') as T; } catch { return fallback; }
}

export default function EmailReviewModal({ draft, isOpen, onClose, onAction }: Props) {
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [revisionNotes, setRevisionNotes] = useState('');
  const [showReject, setShowReject] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState('');

  // Attachments
  const [attachments, setAttachments] = useState<EmailAttachment[]>([]);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // CTA Buttons
  const [ctaButtons, setCtaButtons] = useState<CTAButton[]>([]);
  const [showCustomBtn, setShowCustomBtn] = useState(false);
  const [customBtnLabel, setCustomBtnLabel] = useState('');
  const [customBtnUrl, setCustomBtnUrl] = useState('');

  useEffect(() => {
    if (draft) {
      setSubject(draft.subject);
      setBody(draft.body);
      setRevisionNotes('');
      setShowReject(false);
      setShowTemplates(false);
      setShowCustomBtn(false);
      setError('');
      setAttachments(parseJson<EmailAttachment[]>(draft.attachments, []));
      setCtaButtons(parseJson<CTAButton[]>(draft.cta_buttons, []));
    }
  }, [draft]);

  if (!isOpen || !draft) return null;

  async function patchDraft(fields: Record<string, unknown>) {
    await fetch(`/api/email-drafts/${draft!.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fields),
    }).catch(() => {});
  }

  async function approve() {
    setLoading('approve'); setError('');
    try {
      const res = await fetch(`/api/email-drafts/${draft!.id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject, body }),
      });
      if (!res.ok) throw new Error('Failed');
      onAction(); onClose();
    } catch { setError('Failed to approve. Please try again.'); }
    finally { setLoading(null); }
  }

  async function reject() {
    if (!revisionNotes.trim()) { setError('Please add revision notes before rejecting.'); return; }
    setLoading('reject'); setError('');
    try {
      const res = await fetch(`/api/email-drafts/${draft!.id}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ revision_notes: revisionNotes }),
      });
      if (!res.ok) throw new Error('Failed');
      onAction(); onClose();
    } catch { setError('Failed to reject.'); }
    finally { setLoading(null); }
  }

  async function regenerate() {
    setLoading('regenerate'); setError('');
    try {
      const res = await fetch(`/api/email-drafts/${draft!.id}/regenerate`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSubject(data.subject); setBody(data.body); setRevisionNotes(''); setShowReject(false);
      onAction();
    } catch { setError('Failed to regenerate.'); }
    finally { setLoading(null); }
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading(true);
    try {
      const uploaded = await Promise.all(files.map(async (file) => {
        const fd = new FormData();
        fd.append('file', file);
        const res = await fetch('/api/email-drafts/upload', { method: 'POST', body: fd });
        return res.json() as Promise<EmailAttachment>;
      }));
      const next = [...attachments, ...uploaded];
      setAttachments(next);
      patchDraft({ attachments: next });
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  function removeAttachment(idx: number) {
    const next = attachments.filter((_, i) => i !== idx);
    setAttachments(next);
    patchDraft({ attachments: next });
  }

  function addPresetButton(preset: { label: string; url: string }) {
    const next = [...ctaButtons, { id: Math.random().toString(36).slice(2), label: preset.label, url: preset.url }];
    setCtaButtons(next);
    patchDraft({ cta_buttons: next });
  }

  function addCustomButton() {
    if (!customBtnLabel.trim() || !customBtnUrl.trim()) return;
    const next = [...ctaButtons, { id: Math.random().toString(36).slice(2), label: customBtnLabel.trim(), url: customBtnUrl.trim() }];
    setCtaButtons(next);
    patchDraft({ cta_buttons: next });
    setCustomBtnLabel(''); setCustomBtnUrl(''); setShowCustomBtn(false);
  }

  function removeButton(id: string) {
    const next = ctaButtons.filter(b => b.id !== id);
    setCtaButtons(next);
    patchDraft({ cta_buttons: next });
  }

  return (
    <>
      <TemplateSelectorModal
        isOpen={showTemplates}
        onClose={() => setShowTemplates(false)}
        onSelect={(s, b) => { setSubject(s); setBody(b); }}
        leadName={draft.lead_name}
        leadCompany={draft.lead_company}
        leadProblem={draft.lead_problem}
      />
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col">

          {/* Header */}
          <div className="flex items-start justify-between px-6 py-4 border-b border-gray-100 shrink-0">
            <div>
              <h2 className="text-base font-semibold text-gray-900">Review Email Draft</h2>
              <p className="text-xs text-gray-500 mt-0.5">To: {draft.lead_name} &lt;{draft.lead_email}&gt; · {draft.lead_company}</p>
              {draft.revision_count > 0 && <p className="text-xs text-amber-600 mt-0.5">Revision #{draft.revision_count}</p>}
            </div>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 mt-0.5">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Select from Template row */}
          <div className="px-6 py-3 border-b border-gray-100 shrink-0">
            <button
              onClick={() => setShowTemplates(true)}
              disabled={loading !== null}
              className="w-full flex items-center gap-3 px-4 py-2.5 bg-violet-50 border border-violet-200 rounded-xl text-sm font-medium text-violet-700 hover:bg-violet-100 disabled:opacity-50 transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4 shrink-0">
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-8.69-6.44l-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44z" />
              </svg>
              <span className="flex-1 text-left">Select from Template</span>
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4 text-violet-400">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
              </svg>
            </button>
          </div>

          {/* Scrollable body */}
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
            {error && <div className="bg-red-50 text-red-700 text-sm px-4 py-3 rounded-lg border border-red-200">{error}</div>}
            {draft.revision_notes && !showReject && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3">
                <p className="text-xs font-semibold text-amber-700 mb-1">Previous Revision Notes</p>
                <p className="text-sm text-amber-800">{draft.revision_notes}</p>
              </div>
            )}

            {/* Subject */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Subject Line</label>
              <input value={subject} onChange={e => setSubject(e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
            </div>

            {/* Body */}
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Email Body</label>
              <textarea value={body} onChange={e => setBody(e.target.value)} rows={9}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none font-mono leading-relaxed" />
            </div>

            {/* CTA Buttons */}
            <div className="border border-gray-200 rounded-xl overflow-hidden">
              <div className="flex items-center justify-between px-4 py-2.5 bg-gray-50 border-b border-gray-100">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">CTA Buttons</p>
                <p className="text-xs text-gray-400">Appended below your email body</p>
              </div>

              {/* Added buttons preview */}
              {ctaButtons.length > 0 && (
                <div className="px-4 py-3 flex flex-wrap gap-2 border-b border-gray-100">
                  {ctaButtons.map(btn => (
                    <div key={btn.id} className="group relative flex items-center gap-2 pl-4 pr-2 py-1.5 bg-violet-600 text-white rounded-lg text-xs font-medium">
                      <span>{btn.label}</span>
                      <button
                        onClick={() => removeButton(btn.id)}
                        className="w-4 h-4 bg-white/20 hover:bg-white/40 rounded-full flex items-center justify-center transition-colors leading-none"
                      >×</button>
                    </div>
                  ))}
                </div>
              )}

              {/* Add buttons */}
              <div className="px-4 py-3 space-y-2">
                <div className="flex gap-2 flex-wrap">
                  {BUTTON_PRESETS.filter(p => !ctaButtons.find(b => b.label === p.label)).map(p => (
                    <button
                      key={p.label}
                      onClick={() => addPresetButton(p)}
                      className="px-3 py-1 border border-dashed border-gray-300 text-gray-600 rounded-lg text-xs hover:border-violet-400 hover:text-violet-700 hover:bg-violet-50 transition-colors"
                    >
                      + {p.label}
                    </button>
                  ))}
                  <button
                    onClick={() => setShowCustomBtn(!showCustomBtn)}
                    className={`px-3 py-1 border border-dashed rounded-lg text-xs transition-colors ${showCustomBtn ? 'border-violet-400 text-violet-700 bg-violet-50' : 'border-gray-300 text-gray-600 hover:border-violet-400 hover:text-violet-700'}`}
                  >
                    + Custom
                  </button>
                </div>

                {showCustomBtn && (
                  <div className="flex gap-2 pt-1">
                    <input
                      value={customBtnLabel}
                      onChange={e => setCustomBtnLabel(e.target.value)}
                      placeholder="Button label"
                      className="w-32 px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-violet-500"
                    />
                    <input
                      value={customBtnUrl}
                      onChange={e => setCustomBtnUrl(e.target.value)}
                      placeholder="https://..."
                      className="flex-1 px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-violet-500"
                      onKeyDown={e => e.key === 'Enter' && addCustomButton()}
                    />
                    <button
                      onClick={addCustomButton}
                      disabled={!customBtnLabel.trim() || !customBtnUrl.trim()}
                      className="px-3 py-1.5 bg-violet-600 text-white rounded-lg text-xs font-medium hover:bg-violet-700 disabled:opacity-40 transition-colors"
                    >
                      Add
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Attachments */}
            <div className="border border-gray-200 rounded-xl overflow-hidden">
              <div className="flex items-center justify-between px-4 py-2.5 bg-gray-50 border-b border-gray-100">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Attachments</p>
                <label className="cursor-pointer text-xs font-medium text-violet-600 hover:text-violet-700 transition-colors">
                  <input ref={fileInputRef} type="file" accept="image/*,.pdf" multiple className="hidden" onChange={handleUpload} disabled={uploading} />
                  {uploading ? (
                    <span className="flex items-center gap-1">
                      <svg className="animate-spin w-3 h-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                      Uploading...
                    </span>
                  ) : '+ Add File'}
                </label>
              </div>

              {attachments.length === 0 ? (
                <label className="cursor-pointer block">
                  <input type="file" accept="image/*,.pdf" multiple className="hidden" onChange={handleUpload} disabled={uploading} />
                  <div className="px-4 py-5 text-center">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6 text-gray-300 mx-auto mb-1.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M18.375 12.739l-7.693 7.693a4.5 4.5 0 01-6.364-6.364l10.94-10.94A3 3 0 1119.5 7.372L8.552 18.32m.009-.01l-.01.01m5.699-9.941l-7.81 7.81a1.5 1.5 0 002.112 2.13" />
                    </svg>
                    <p className="text-xs text-gray-400">Drop PDFs or images here, or <span className="text-violet-600 underline">browse</span></p>
                  </div>
                </label>
              ) : (
                <div className="p-3 space-y-2">
                  {attachments.map((att, i) => (
                    <div key={i} className="flex items-center gap-3 p-2 bg-gray-50 rounded-lg">
                      {att.type === 'image' ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={att.url} className="w-10 h-10 object-cover rounded-md shrink-0" alt={att.name} />
                      ) : (
                        <div className="w-10 h-10 bg-red-50 border border-red-100 rounded-md flex flex-col items-center justify-center shrink-0">
                          <span className="text-red-500 text-[9px] font-bold leading-none">PDF</span>
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-gray-800 truncate">{att.name}</p>
                        <p className="text-xs text-gray-400">{formatSize(att.size)}</p>
                      </div>
                      <button onClick={() => removeAttachment(i)} className="text-gray-300 hover:text-red-500 transition-colors p-1">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ))}
                  <label className="cursor-pointer flex items-center gap-1.5 text-xs text-violet-600 hover:text-violet-700 px-2 pt-1 transition-colors">
                    <input type="file" accept="image/*,.pdf" multiple className="hidden" onChange={handleUpload} disabled={uploading} />
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                    </svg>
                    Add another file
                  </label>
                </div>
              )}
            </div>

            {/* Live email preview — only shown when buttons or attachments are present */}
            {(ctaButtons.length > 0 || attachments.length > 0) && (
              <div className="border border-blue-100 rounded-xl overflow-hidden">
                <div className="flex items-center gap-2 px-4 py-2.5 bg-blue-50 border-b border-blue-100 shrink-0">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4 text-blue-500 shrink-0">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 13.5h3.86a2.25 2.25 0 012.012 1.244l.256.512a2.25 2.25 0 002.013 1.244h3.218a2.25 2.25 0 002.013-1.244l.256-.512a2.25 2.25 0 012.013-1.244h3.859m-19.5.338V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18v-4.162c0-.224-.034-.447-.1-.661L19.24 5.338a2.25 2.25 0 00-2.15-1.588H6.911a2.25 2.25 0 00-2.15 1.588L2.35 13.177a2.25 2.25 0 00-.1.661z" />
                  </svg>
                  <p className="text-xs font-semibold text-blue-700">What the recipient will receive</p>
                </div>
                <div className="px-4 py-3 space-y-3 max-h-48 overflow-y-auto">
                  <pre className="text-xs text-gray-600 whitespace-pre-wrap font-mono leading-relaxed line-clamp-6">{body}</pre>

                  {ctaButtons.length > 0 && (
                    <div className="border-t border-gray-100 pt-3">
                      <p className="text-[10px] text-gray-400 uppercase tracking-wider mb-2">Buttons appended</p>
                      <div className="flex flex-wrap gap-2">
                        {ctaButtons.map(btn => (
                          <span key={btn.id} className="inline-flex items-center px-4 py-1.5 bg-violet-600 text-white rounded-lg text-xs font-medium">
                            {btn.label}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {attachments.length > 0 && (
                    <div className="border-t border-gray-100 pt-3">
                      <p className="text-[10px] text-gray-400 uppercase tracking-wider mb-2">Attachments included</p>
                      <div className="flex flex-wrap gap-2">
                        {attachments.map((att, i) => (
                          <div key={i} className="flex items-center gap-1.5 px-2.5 py-1.5 bg-gray-100 rounded-lg text-xs text-gray-600">
                            <span>{att.type === 'pdf' ? '📄' : '🖼️'}</span>
                            <span className="truncate max-w-[120px]">{att.name}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Lead problem */}
            <div className="bg-violet-50 rounded-lg px-4 py-3">
              <p className="text-xs font-semibold text-violet-700 mb-1">Lead Problem Statement</p>
              <p className="text-xs text-violet-800">{draft.lead_problem}</p>
            </div>

            {showReject && (
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Revision Notes *</label>
                <textarea value={revisionNotes} onChange={e => setRevisionNotes(e.target.value)} rows={3}
                  placeholder="Tell the AI what to change. e.g. 'Make it shorter', 'Focus more on cost savings', 'Add a question at the end'..."
                  className="w-full px-3 py-2.5 border border-red-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-500 resize-none" />
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-6 py-4 border-t border-gray-100 shrink-0">
            <div className="flex items-center gap-3">
              {!showReject ? (
                <>
                  <button onClick={() => setShowReject(true)} disabled={loading !== null}
                    className="px-4 py-2 border border-red-200 text-red-600 rounded-lg text-sm font-medium hover:bg-red-50 disabled:opacity-50 transition-colors">
                    Reject & Revise
                  </button>
                  <button onClick={regenerate} disabled={loading !== null}
                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 disabled:opacity-50 transition-colors flex items-center gap-1.5">
                    {loading === 'regenerate' ? <><svg className="animate-spin w-3.5 h-3.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>Regenerating...</> : 'Regenerate AI'}
                  </button>
                  <button onClick={approve} disabled={loading !== null}
                    className="ml-auto px-6 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50 transition-colors flex items-center gap-2">
                    {loading === 'approve' ? <><svg className="animate-spin w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>Sending...</> : 'Approve & Send'}
                  </button>
                </>
              ) : (
                <>
                  <button onClick={() => { setShowReject(false); setError(''); }} disabled={loading !== null}
                    className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">Cancel</button>
                  <button onClick={reject} disabled={loading !== null}
                    className="ml-auto px-6 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50 transition-colors flex items-center gap-2">
                    {loading === 'reject' ? 'Sending back...' : 'Reject & Send for Revision'}
                  </button>
                </>
              )}
            </div>
          </div>

        </div>
      </div>
    </>
  );
}
