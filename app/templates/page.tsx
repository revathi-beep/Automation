'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import { EMAIL_TEMPLATES, TEMPLATE_CATEGORIES, TemplateCategory, EmailTemplate } from '@/lib/templates';

/* ── shared types ── */
interface CTAButton { id: string; label: string; url: string; }
interface EmailAttachment { name: string; url: string; type: 'image' | 'pdf'; size: number; }

interface EmailCustom {
  id: number; name: string; category: string; description: string;
  subject: string; body: string; cta_buttons: string; attachments: string; created_at: string;
}
interface HubItem {
  id: number; type: string; name: string; description: string;
  data: string; tags: string; created_at: string;
}

/* ── WA template data ── */
interface WAData { message: string; buttons: string[]; category: string; }
/* ── LinkedIn ad data ── */
interface LinkedInData { ad_type: string; headline: string; intro_text: string; cta: string; destination_url: string; target_audience: string; }
/* ── General post data ── */
interface PostData { platform: string; content: string; hashtags: string[]; image_url: string; }

type Tab = 'email' | 'whatsapp' | 'linkedin' | 'post';

const TAB_META: Record<Tab, { label: string; icon: string; color: string; bg: string }> = {
  email:    { label: 'Email',          icon: '✉️',  color: 'text-blue-700',   bg: 'bg-blue-50 border-blue-200' },
  whatsapp: { label: 'WhatsApp',       icon: '💬',  color: 'text-green-700',  bg: 'bg-green-50 border-green-200' },
  linkedin: { label: 'LinkedIn Ads',   icon: '💼',  color: 'text-sky-700',    bg: 'bg-sky-50 border-sky-200' },
  post:     { label: 'General Posts',  icon: '📝',  color: 'text-violet-700', bg: 'bg-violet-50 border-violet-200' },
};

const WA_CATEGORIES = ['Marketing', 'Utility', 'OTP', 'Authentication'];
const LI_AD_TYPES   = ['Single Image Ad', 'Text Ad', 'Carousel Ad', 'Video Ad'];
const LI_CTAS       = ['Learn More', 'Request Demo', 'Sign Up', 'Register', 'Download', 'Get Quote', 'Contact Us', 'Subscribe'];
const POST_PLATFORMS = ['LinkedIn', 'Twitter / X', 'Instagram', 'Facebook', 'General'];

const blank_wa:  WAData       = { message: '', buttons: [], category: 'Marketing' };
const blank_li:  LinkedInData = { ad_type: 'Single Image Ad', headline: '', intro_text: '', cta: 'Learn More', destination_url: '', target_audience: '' };
const blank_post: PostData    = { platform: 'LinkedIn', content: '', hashtags: [], image_url: '' };

/* ── Schedule modal ── */
function ScheduleModal({ name, type, onClose }: { name: string; type: Tab; onClose: () => void }) {
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  const typeLabel = TAB_META[type].label;
  const icon = TAB_META[type].icon;

  async function schedule() {
    if (!date) return;
    setSaving(true);
    await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: `${icon} [${typeLabel}] ${name}`,
        due_date: date,
        due_time: time || null,
        description: note || null,
        color: type === 'email' ? 'blue' : type === 'whatsapp' ? 'green' : type === 'linkedin' ? 'violet' : 'orange',
      }),
    });
    setSaving(false);
    setDone(true);
    setTimeout(onClose, 1200);
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6" onClick={e => e.stopPropagation()}>
        {done ? (
          <div className="text-center py-4">
            <p className="text-3xl mb-2">✅</p>
            <p className="font-semibold text-gray-800">Scheduled to Calendar!</p>
            <p className="text-sm text-gray-500 mt-1">Open Calendar to view</p>
          </div>
        ) : (
          <>
            <h3 className="font-bold text-gray-900 mb-1">Schedule to Calendar</h3>
            <p className="text-xs text-gray-500 mb-4 truncate">{icon} {name}</p>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1">Date *</label>
                <input type="date" value={date} onChange={e => setDate(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1">Time (optional)</label>
                <input type="time" value={time} onChange={e => setTime(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1">Note (optional)</label>
                <input value={note} onChange={e => setNote(e.target.value)} placeholder="e.g. Post to LinkedIn after approval"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
              </div>
            </div>
            <div className="flex gap-2 mt-5">
              <button onClick={onClose} className="flex-1 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50">Cancel</button>
              <button onClick={schedule} disabled={!date || saving}
                className="flex-1 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-lg text-sm font-semibold disabled:opacity-50 transition-colors">
                {saving ? 'Scheduling…' : '📅 Schedule'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ── Content card (WA / LinkedIn / Post) ── */
function HubCard({ item, onEdit, onSchedule }: { item: HubItem; onEdit: () => void; onSchedule: () => void }) {
  const type = item.type as Tab;
  const meta = TAB_META[type] ?? TAB_META.post;
  let preview = '';
  try {
    const d = JSON.parse(item.data);
    if (type === 'whatsapp') preview = d.message ?? '';
    if (type === 'linkedin') preview = d.headline ? `${d.headline}\n${d.intro_text ?? ''}` : d.intro_text ?? '';
    if (type === 'post') preview = d.content ?? '';
  } catch { /* */ }
  let tags: string[] = [];
  try { tags = JSON.parse(item.tags) ?? []; } catch { /* */ }

  return (
    <div className={`bg-white rounded-xl border shadow-sm p-5 flex flex-col ${meta.bg}`}>
      <div className="flex items-start justify-between gap-2 mb-2">
        <h3 className="text-sm font-bold text-gray-900 leading-snug">{item.name}</h3>
        <span className={`text-xs px-2 py-0.5 rounded-full font-semibold shrink-0 ${meta.color} bg-white border`}>{meta.icon} {meta.label}</span>
      </div>
      {item.description && <p className="text-xs text-gray-500 mb-2">{item.description}</p>}
      <p className="text-xs text-gray-600 line-clamp-3 flex-1 leading-relaxed whitespace-pre-line">{preview || '—'}</p>
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {tags.map(t => <span key={t} className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full">#{t}</span>)}
        </div>
      )}
      <div className="flex gap-2 mt-4">
        <button onClick={onEdit} className="flex-1 py-1.5 border border-gray-200 text-gray-600 rounded-lg text-xs font-medium hover:bg-gray-50 transition-colors">Edit</button>
        <button onClick={onSchedule} className="flex-1 py-1.5 bg-violet-600 hover:bg-violet-700 text-white rounded-lg text-xs font-semibold transition-colors">📅 Schedule</button>
      </div>
    </div>
  );
}

/* ── WhatsApp form ── */
function WAForm({ data, onChange }: { data: WAData; onChange: (d: WAData) => void }) {
  const [btnInput, setBtnInput] = useState('');
  return (
    <div className="space-y-4">
      <div>
        <label className="form-label">Category</label>
        <select value={data.category} onChange={e => onChange({ ...data, category: e.target.value })} className="form-input">
          {WA_CATEGORIES.map(c => <option key={c}>{c}</option>)}
        </select>
      </div>
      <div>
        <label className="form-label">Message Body *</label>
        <textarea rows={6} value={data.message} onChange={e => onChange({ ...data, message: e.target.value })}
          placeholder={'Hi {{name}},\n\nYour message here...'}
          className="form-input resize-none font-mono text-xs leading-relaxed" />
        <p className="text-xs text-gray-400 mt-1">Use {'{{name}}'}, {'{{company}}'} as placeholders · {data.message.length} chars</p>
      </div>
      <div>
        <label className="form-label">Quick Reply Buttons (max 3)</label>
        <div className="flex gap-2">
          <input value={btnInput} onChange={e => setBtnInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && btnInput.trim() && data.buttons.length < 3) { onChange({ ...data, buttons: [...data.buttons, btnInput.trim()] }); setBtnInput(''); } }}
            placeholder="Button label, press Enter…"
            disabled={data.buttons.length >= 3}
            className="flex-1 form-input text-xs" />
          <button onClick={() => { if (btnInput.trim() && data.buttons.length < 3) { onChange({ ...data, buttons: [...data.buttons, btnInput.trim()] }); setBtnInput(''); } }}
            disabled={!btnInput.trim() || data.buttons.length >= 3}
            className="px-3 py-2 bg-green-600 text-white rounded-lg text-xs disabled:opacity-40">Add</button>
        </div>
        {data.buttons.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2">
            {data.buttons.map((b, i) => (
              <span key={i} className="inline-flex items-center gap-1 bg-green-50 border border-green-200 text-green-700 px-3 py-1 rounded-full text-xs font-medium">
                {b}
                <button onClick={() => onChange({ ...data, buttons: data.buttons.filter((_, j) => j !== i) })} className="ml-1 text-green-400 hover:text-green-800">×</button>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* ── LinkedIn Ad form ── */
function LinkedInForm({ data, onChange }: { data: LinkedInData; onChange: (d: LinkedInData) => void }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="form-label">Ad Type</label>
          <select value={data.ad_type} onChange={e => onChange({ ...data, ad_type: e.target.value })} className="form-input">
            {LI_AD_TYPES.map(t => <option key={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label className="form-label">CTA Button</label>
          <select value={data.cta} onChange={e => onChange({ ...data, cta: e.target.value })} className="form-input">
            {LI_CTAS.map(c => <option key={c}>{c}</option>)}
          </select>
        </div>
      </div>
      <div>
        <label className="form-label">Headline * <span className="text-gray-400 font-normal">({data.headline.length}/150)</span></label>
        <input value={data.headline} maxLength={150} onChange={e => onChange({ ...data, headline: e.target.value })}
          placeholder="Reduce Production Delays by 40% — PatternLab" className="form-input" />
      </div>
      <div>
        <label className="form-label">Ad Copy / Intro Text * <span className="text-gray-400 font-normal">({data.intro_text.length}/600)</span></label>
        <textarea rows={5} value={data.intro_text} maxLength={600} onChange={e => onChange({ ...data, intro_text: e.target.value })}
          placeholder="Manufacturing plants lose lakhs every month to the Late Order Tax…"
          className="form-input resize-none text-sm leading-relaxed" />
      </div>
      <div>
        <label className="form-label">Target Audience</label>
        <input value={data.target_audience} onChange={e => onChange({ ...data, target_audience: e.target.value })}
          placeholder="e.g. Manufacturing plant heads, COOs in SMBs with 100–500 employees"
          className="form-input text-sm" />
      </div>
      <div>
        <label className="form-label">Destination URL</label>
        <input value={data.destination_url} onChange={e => onChange({ ...data, destination_url: e.target.value })}
          placeholder="https://patternlab.ai/demo" className="form-input text-sm" />
      </div>
    </div>
  );
}

/* ── General Post form ── */
function PostForm({ data, onChange }: { data: PostData; onChange: (d: PostData) => void }) {
  const [tagInput, setTagInput] = useState('');
  const maxChars = data.platform === 'Twitter / X' ? 280 : 3000;
  return (
    <div className="space-y-4">
      <div>
        <label className="form-label">Platform</label>
        <div className="flex gap-2 flex-wrap">
          {POST_PLATFORMS.map(p => (
            <button key={p} type="button" onClick={() => onChange({ ...data, platform: p })}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${data.platform === p ? 'bg-violet-600 text-white border-violet-600' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
              {p}
            </button>
          ))}
        </div>
      </div>
      <div>
        <label className="form-label">Post Content * <span className="text-gray-400 font-normal">({data.content.length}/{maxChars})</span></label>
        <textarea rows={7} value={data.content} maxLength={maxChars} onChange={e => onChange({ ...data, content: e.target.value })}
          placeholder={`Write your ${data.platform} post here…\n\nShare insights, results, and a clear CTA.`}
          className="form-input resize-none text-sm leading-relaxed" />
      </div>
      <div>
        <label className="form-label">Hashtags</label>
        <div className="flex gap-2">
          <input value={tagInput} onChange={e => setTagInput(e.target.value.replace(/[^a-zA-Z0-9]/g, ''))}
            onKeyDown={e => { if (e.key === 'Enter' && tagInput.trim()) { onChange({ ...data, hashtags: [...data.hashtags, tagInput.trim()] }); setTagInput(''); } }}
            placeholder="Tag (press Enter)" className="flex-1 form-input text-xs" />
        </div>
        {data.hashtags.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2">
            {data.hashtags.map((t, i) => (
              <span key={i} className="inline-flex items-center gap-1 bg-violet-50 border border-violet-200 text-violet-700 px-2 py-0.5 rounded-full text-xs">
                #{t}
                <button onClick={() => onChange({ ...data, hashtags: data.hashtags.filter((_, j) => j !== i) })} className="ml-0.5 text-violet-400 hover:text-violet-800">×</button>
              </span>
            ))}
          </div>
        )}
      </div>
      <div>
        <label className="form-label">Image URL (optional)</label>
        <input value={data.image_url} onChange={e => onChange({ ...data, image_url: e.target.value })}
          placeholder="https://…" className="form-input text-sm" />
        {data.image_url && <img src={data.image_url} alt="preview" className="mt-2 rounded-lg max-h-32 object-cover border border-gray-200" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />}
      </div>
    </div>
  );
}

/* ── Email card (same as before) ── */
const EMAIL_BLANK = { name: '', category: 'cold-outreach' as TemplateCategory, description: '', subject: '', body: '', ctaButtons: [] as CTAButton[], attachments: [] as EmailAttachment[] };
const CTA_PRESETS = [
  { label: 'Book a Demo', url: 'https://calendly.com/patternlab/demo' },
  { label: 'View Pricing', url: 'https://patternlab.ai/pricing' },
  { label: 'Learn More', url: 'https://patternlab.ai' },
];

/* ── Main page ── */
export default function ContentHubPage() {
  const [tab, setTab] = useState<Tab>('email');
  const [emailCustom, setEmailCustom] = useState<EmailCustom[]>([]);
  const [hubItems, setHubItems] = useState<HubItem[]>([]);
  const [scheduleTarget, setScheduleTarget] = useState<{ name: string; type: Tab } | null>(null);
  const [editItem, setEditItem] = useState<HubItem | null>(null);
  const [isNew, setIsNew] = useState(false);

  // Email modal state
  const [emailEdit, setEmailEdit] = useState<{
    mode: 'new' | 'builtin' | 'custom'; dbId?: number;
    form: typeof EMAIL_BLANK;
  } | null>(null);
  const [emailSaving, setEmailSaving] = useState(false);
  const [emailDeleting, setEmailDeleting] = useState(false);
  const [showCtaForm, setShowCtaForm] = useState(false);
  const [ctaLabel, setCtaLabel] = useState('');
  const [ctaUrl, setCtaUrl] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Hub item form state
  const [hubName, setHubName] = useState('');
  const [hubDesc, setHubDesc] = useState('');
  const [waData, setWaData] = useState<WAData>({ ...blank_wa });
  const [liData, setLiData] = useState<LinkedInData>({ ...blank_li });
  const [postData, setPostData] = useState<PostData>({ ...blank_post });
  const [hubSaving, setHubSaving] = useState(false);
  const [hubDeleting, setHubDeleting] = useState(false);

  const loadEmail = useCallback(() => {
    fetch('/api/templates').then(r => r.json()).then(d => setEmailCustom(Array.isArray(d) ? d : []));
  }, []);
  const loadHub = useCallback(() => {
    fetch('/api/content-hub').then(r => r.json()).then(d => setHubItems(Array.isArray(d) ? d : []));
  }, []);

  useEffect(() => { loadEmail(); loadHub(); }, [loadEmail, loadHub]);

  const tabItems = hubItems.filter(i => i.type === tab);

  /* ── Email helpers ── */
  function openEmailNew() { setEmailEdit({ mode: 'new', form: { ...EMAIL_BLANK } }); setShowCtaForm(false); }
  function openEmailBuiltin(t: EmailTemplate) { setEmailEdit({ mode: 'builtin', form: { name: t.name, category: t.category, description: t.description, subject: t.subject, body: t.body, ctaButtons: [], attachments: [] } }); setShowCtaForm(false); }
  function openEmailCustom(t: EmailCustom) {
    let ctaButtons: CTAButton[] = []; let attachments: EmailAttachment[] = [];
    try { ctaButtons = JSON.parse(t.cta_buttons || '[]'); } catch { /* */ }
    try { attachments = JSON.parse(t.attachments || '[]'); } catch { /* */ }
    setEmailEdit({ mode: 'custom', dbId: t.id, form: { name: t.name, category: t.category as TemplateCategory, description: t.description, subject: t.subject, body: t.body, ctaButtons, attachments } });
    setShowCtaForm(false);
  }
  function setEmailField(field: string, value: string) { setEmailEdit(p => p ? { ...p, form: { ...p.form, [field]: value } } : null); }
  async function saveEmail() {
    if (!emailEdit) return;
    setEmailSaving(true);
    const { form, mode, dbId } = emailEdit;
    const payload = { name: form.name.trim(), category: form.category, description: form.description.trim(), subject: form.subject.trim(), body: form.body.trim(), cta_buttons: JSON.stringify(form.ctaButtons), attachments: JSON.stringify(form.attachments) };
    if (mode === 'custom' && dbId) await fetch(`/api/templates/${dbId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    else await fetch('/api/templates', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    loadEmail(); setEmailEdit(null); setEmailSaving(false);
  }
  async function deleteEmail() {
    if (!emailEdit?.dbId) return;
    setEmailDeleting(true);
    await fetch(`/api/templates/${emailEdit.dbId}`, { method: 'DELETE' });
    loadEmail(); setEmailEdit(null); setEmailDeleting(false);
  }

  /* ── Hub item helpers ── */
  function openHubNew() {
    setIsNew(true); setEditItem(null);
    setHubName(''); setHubDesc('');
    setWaData({ ...blank_wa }); setLiData({ ...blank_li }); setPostData({ ...blank_post });
  }
  function openHubEdit(item: HubItem) {
    setIsNew(false); setEditItem(item);
    setHubName(item.name); setHubDesc(item.description);
    try {
      const d = JSON.parse(item.data);
      if (item.type === 'whatsapp') setWaData({ ...blank_wa, ...d });
      if (item.type === 'linkedin') setLiData({ ...blank_li, ...d });
      if (item.type === 'post') setPostData({ ...blank_post, ...d });
    } catch { /* */ }
  }
  function closeHub() { setEditItem(null); setIsNew(false); }
  async function saveHub() {
    if (!hubName.trim()) return;
    setHubSaving(true);
    const data = tab === 'whatsapp' ? waData : tab === 'linkedin' ? liData : postData;
    if (editItem && !isNew) {
      await fetch(`/api/content-hub/${editItem.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: hubName, description: hubDesc, data }) });
    } else {
      await fetch('/api/content-hub', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: tab, name: hubName, description: hubDesc, data }) });
    }
    loadHub(); closeHub(); setHubSaving(false);
  }
  async function deleteHub() {
    if (!editItem) return;
    setHubDeleting(true);
    await fetch(`/api/content-hub/${editItem.id}`, { method: 'DELETE' });
    loadHub(); closeHub(); setHubDeleting(false);
  }

  const showHubModal = (tab !== 'email') && (isNew || editItem !== null);
  const hubCanSave = hubName.trim() && (
    tab === 'whatsapp' ? waData.message.trim() :
    tab === 'linkedin' ? liData.headline.trim() && liData.intro_text.trim() :
    postData.content.trim()
  );

  const emailCount = EMAIL_TEMPLATES.length + emailCustom.length;
  const tabCount = (t: Tab) => t === 'email' ? emailCount : hubItems.filter(i => i.type === t).length;

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Content Hub</h1>
          <p className="text-gray-500 text-sm mt-1">Create, manage and schedule all your content from one place</p>
        </div>
        <button
          onClick={tab === 'email' ? openEmailNew : openHubNew}
          className="flex items-center gap-2 px-4 py-2.5 bg-violet-600 text-white rounded-xl text-sm font-semibold hover:bg-violet-700 transition-colors shadow-sm"
        >
          <svg fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>
          New {TAB_META[tab].label}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 border-b border-gray-100 pb-0">
        {(Object.entries(TAB_META) as [Tab, typeof TAB_META[Tab]][]).map(([key, meta]) => (
          <button key={key} onClick={() => setTab(key)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-t-xl border-b-2 transition-all ${tab === key ? 'border-violet-600 text-violet-700 bg-violet-50' : 'border-transparent text-gray-500 hover:text-gray-800 hover:bg-gray-50'}`}>
            <span>{meta.icon}</span>
            {meta.label}
            <span className={`text-xs px-1.5 py-0.5 rounded-full font-bold ${tab === key ? 'bg-violet-600 text-white' : 'bg-gray-100 text-gray-500'}`}>{tabCount(key)}</span>
          </button>
        ))}
      </div>

      {/* ── EMAIL TAB ── */}
      {tab === 'email' && (
        <>
          {/* Category filter */}
          <div className="flex gap-2 mb-5 flex-wrap">
            {(['all', ...Object.keys(TEMPLATE_CATEGORIES)] as (TemplateCategory | 'all')[]).map(k => {
              const count = k === 'all' ? emailCount : EMAIL_TEMPLATES.filter(t => t.category === k).length + emailCustom.filter(t => t.category === k).length;
              return (
                <button key={k} className="px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600 hover:bg-violet-100 hover:text-violet-700 transition-colors">
                  {k === 'all' ? 'All' : TEMPLATE_CATEGORIES[k as TemplateCategory]} ({count})
                </button>
              );
            })}
          </div>

          {emailCustom.length > 0 && (
            <div className="mb-8">
              <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Your Templates</p>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {emailCustom.map(t => (
                  <div key={t.id} className="bg-white rounded-xl border border-blue-100 shadow-sm p-5 flex flex-col">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h3 className="text-sm font-bold text-gray-900">{t.name}</h3>
                      <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full font-semibold shrink-0">Custom</span>
                    </div>
                    {t.description && <p className="text-xs text-gray-500 mb-2">{t.description}</p>}
                    <div className="bg-gray-50 rounded-lg px-3 py-2 mb-2">
                      <p className="text-xs text-gray-400 mb-0.5">Subject</p>
                      <p className="text-xs text-gray-800 font-medium">{t.subject}</p>
                    </div>
                    <p className="text-xs text-gray-500 line-clamp-3 flex-1">{t.body.replace(/\n/g, ' ')}</p>
                    <div className="flex gap-2 mt-4">
                      <button onClick={() => openEmailCustom(t)} className="flex-1 py-1.5 border border-gray-200 text-gray-600 rounded-lg text-xs font-medium hover:bg-gray-50">Edit</button>
                      <button onClick={() => setScheduleTarget({ name: t.name, type: 'email' })} className="flex-1 py-1.5 bg-violet-600 text-white rounded-lg text-xs font-semibold hover:bg-violet-700">📅 Schedule</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Pre-built Templates</p>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {EMAIL_TEMPLATES.map(t => (
              <div key={t.id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 flex flex-col">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h3 className="text-sm font-bold text-gray-900">{t.name}</h3>
                  <span className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full shrink-0">{TEMPLATE_CATEGORIES[t.category]}</span>
                </div>
                <p className="text-xs text-gray-500 mb-2">{t.description}</p>
                <div className="bg-gray-50 rounded-lg px-3 py-2 mb-2">
                  <p className="text-xs text-gray-400 mb-0.5">Subject</p>
                  <p className="text-xs text-gray-800 font-medium">{t.subject}</p>
                </div>
                <p className="text-xs text-gray-500 line-clamp-3 flex-1">{t.body.replace(/\n/g, ' ')}</p>
                <div className="flex gap-2 mt-4">
                  <button onClick={() => openEmailBuiltin(t)} className="flex-1 py-1.5 border border-gray-200 text-gray-700 rounded-lg text-xs font-medium hover:bg-gray-50">Edit / Clone</button>
                  <button onClick={() => setScheduleTarget({ name: t.name, type: 'email' })} className="flex-1 py-1.5 bg-violet-600 text-white rounded-lg text-xs font-semibold hover:bg-violet-700">📅 Schedule</button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* ── WA / LinkedIn / Post TABS ── */}
      {tab !== 'email' && (
        <>
          {tabItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <span className="text-5xl mb-4">{TAB_META[tab].icon}</span>
              <p className="text-gray-500 font-medium">No {TAB_META[tab].label} yet</p>
              <p className="text-gray-400 text-sm mt-1">Click &quot;New {TAB_META[tab].label}&quot; to create your first one</p>
              <button onClick={openHubNew} className="mt-4 px-4 py-2 bg-violet-600 text-white rounded-xl text-sm font-semibold hover:bg-violet-700">
                + New {TAB_META[tab].label}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {tabItems.map(item => (
                <HubCard key={item.id} item={item}
                  onEdit={() => openHubEdit(item)}
                  onSchedule={() => setScheduleTarget({ name: item.name, type: tab })} />
              ))}
            </div>
          )}
        </>
      )}

      {/* ── Email modal (unchanged logic) ── */}
      {emailEdit && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b shrink-0">
              <div>
                <h2 className="font-bold text-gray-900">{emailEdit.mode === 'new' ? 'New Email Template' : 'Edit Email Template'}</h2>
                {emailEdit.mode === 'builtin' && <p className="text-xs text-gray-400 mt-0.5">Saves as your own custom copy</p>}
              </div>
              <button onClick={() => setEmailEdit(null)} className="text-gray-400 hover:text-gray-600">
                <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="form-label">Template Name *</label>
                  <input value={emailEdit.form.name} onChange={e => setEmailField('name', e.target.value)} placeholder="e.g. Friendly Follow-Up" className="form-input" />
                </div>
                <div>
                  <label className="form-label">Category</label>
                  <select value={emailEdit.form.category} onChange={e => setEmailField('category', e.target.value)} className="form-input bg-white">
                    {(Object.entries(TEMPLATE_CATEGORIES) as [TemplateCategory, string][]).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </div>
                <div>
                  <label className="form-label">Description</label>
                  <input value={emailEdit.form.description} onChange={e => setEmailField('description', e.target.value)} placeholder="One-line description" className="form-input" />
                </div>
              </div>
              <div>
                <label className="form-label">Subject Line *</label>
                <input value={emailEdit.form.subject} onChange={e => setEmailField('subject', e.target.value)} placeholder="e.g. Quick question about {{company}}" className="form-input" />
              </div>
              <div>
                <label className="form-label">Email Body *</label>
                <textarea value={emailEdit.form.body} onChange={e => setEmailField('body', e.target.value)} rows={9}
                  placeholder={'Hi {{name}},\n\nYour message here...\n\n— The PatternLab Team'}
                  className="form-input resize-none font-mono text-xs leading-relaxed" />
              </div>
              {/* CTA */}
              <div>
                <label className="form-label">CTA Buttons</label>
                <div className="flex gap-2 flex-wrap mb-2">
                  {CTA_PRESETS.map(p => (
                    <button key={p.label} type="button" onClick={() => {
                      if (!emailEdit.form.ctaButtons.some(b => b.label === p.label))
                        setEmailEdit(prev => prev ? { ...prev, form: { ...prev.form, ctaButtons: [...prev.form.ctaButtons, { id: crypto.randomUUID(), ...p }] } } : null);
                    }} disabled={emailEdit.form.ctaButtons.some(b => b.label === p.label)}
                      className="px-3 py-1 border border-gray-200 rounded-lg text-xs text-gray-600 hover:border-violet-400 hover:text-violet-700 disabled:opacity-40 transition-colors">
                      + {p.label}
                    </button>
                  ))}
                  {!showCtaForm && <button type="button" onClick={() => setShowCtaForm(true)} className="px-3 py-1 border border-dashed border-gray-300 rounded-lg text-xs text-gray-500 hover:border-violet-400">+ Custom</button>}
                </div>
                {showCtaForm && (
                  <div className="flex gap-2 mb-2">
                    <input value={ctaLabel} onChange={e => setCtaLabel(e.target.value)} placeholder="Label" className="flex-1 form-input text-xs" />
                    <input value={ctaUrl} onChange={e => setCtaUrl(e.target.value)} placeholder="https://…" className="flex-1 form-input text-xs" />
                    <button type="button" onClick={() => { if (ctaLabel.trim() && ctaUrl.trim()) { setEmailEdit(p => p ? { ...p, form: { ...p.form, ctaButtons: [...p.form.ctaButtons, { id: crypto.randomUUID(), label: ctaLabel.trim(), url: ctaUrl.trim() }] } } : null); setCtaLabel(''); setCtaUrl(''); setShowCtaForm(false); } }} className="px-3 py-2 bg-violet-600 text-white rounded-lg text-xs">Add</button>
                    <button type="button" onClick={() => { setShowCtaForm(false); setCtaLabel(''); setCtaUrl(''); }} className="px-3 py-2 border border-gray-300 text-gray-600 rounded-lg text-xs">Cancel</button>
                  </div>
                )}
                {emailEdit.form.ctaButtons.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {emailEdit.form.ctaButtons.map(b => (
                      <span key={b.id} className="inline-flex items-center gap-1 bg-violet-100 text-violet-800 px-3 py-1 rounded-full text-xs font-medium">
                        {b.label}
                        <button type="button" onClick={() => setEmailEdit(p => p ? { ...p, form: { ...p.form, ctaButtons: p.form.ctaButtons.filter(x => x.id !== b.id) } } : null)}>×</button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div className="bg-violet-50 rounded-lg px-4 py-3">
                <p className="text-xs font-semibold text-violet-700 mb-1">Placeholders</p>
                <p className="text-xs text-violet-800">Use <code className="bg-white px-1 rounded">{'{{name}}'}</code>, <code className="bg-white px-1 rounded">{'{{company}}'}</code>, <code className="bg-white px-1 rounded">{'{{problem}}'}</code></p>
              </div>
            </div>
            <div className="px-6 py-4 border-t shrink-0 flex items-center gap-3">
              {emailEdit.mode === 'custom' && (
                <button onClick={deleteEmail} disabled={emailDeleting || emailSaving} className="px-4 py-2 border border-red-200 text-red-600 rounded-lg text-sm hover:bg-red-50 disabled:opacity-50">
                  {emailDeleting ? 'Deleting…' : 'Delete'}
                </button>
              )}
              <button onClick={() => setEmailEdit(null)} className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm">Cancel</button>
              <button onClick={saveEmail} disabled={emailSaving || emailDeleting || !emailEdit.form.name.trim() || !emailEdit.form.subject.trim() || !emailEdit.form.body.trim()}
                className="ml-auto px-6 py-2 bg-violet-600 text-white rounded-lg text-sm font-semibold hover:bg-violet-700 disabled:opacity-50">
                {emailSaving ? 'Saving…' : emailEdit.mode === 'custom' ? 'Save Changes' : 'Save Template'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Hub item modal (WA / LinkedIn / Post) ── */}
      {showHubModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b shrink-0">
              <h2 className="font-bold text-gray-900">{isNew ? `New ${TAB_META[tab].label}` : `Edit ${TAB_META[tab].label}`}</h2>
              <button onClick={closeHub} className="text-gray-400 hover:text-gray-600">
                <svg fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2">
                  <label className="form-label">Name *</label>
                  <input value={hubName} onChange={e => setHubName(e.target.value)} placeholder="Give this content a name…" className="form-input" />
                </div>
                <div className="col-span-2">
                  <label className="form-label">Description</label>
                  <input value={hubDesc} onChange={e => setHubDesc(e.target.value)} placeholder="Optional one-line description" className="form-input" />
                </div>
              </div>
              {tab === 'whatsapp' && <WAForm data={waData} onChange={setWaData} />}
              {tab === 'linkedin' && <LinkedInForm data={liData} onChange={setLiData} />}
              {tab === 'post' && <PostForm data={postData} onChange={setPostData} />}
            </div>
            <div className="px-6 py-4 border-t shrink-0 flex items-center gap-3">
              {!isNew && editItem && (
                <button onClick={deleteHub} disabled={hubDeleting || hubSaving} className="px-4 py-2 border border-red-200 text-red-600 rounded-lg text-sm hover:bg-red-50 disabled:opacity-50">
                  {hubDeleting ? 'Deleting…' : 'Delete'}
                </button>
              )}
              <button onClick={closeHub} className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm">Cancel</button>
              <button onClick={saveHub} disabled={hubSaving || !hubCanSave}
                className="ml-auto px-6 py-2 bg-violet-600 text-white rounded-lg text-sm font-semibold hover:bg-violet-700 disabled:opacity-50">
                {hubSaving ? 'Saving…' : isNew ? 'Save Content' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Schedule modal ── */}
      {scheduleTarget && <ScheduleModal name={scheduleTarget.name} type={scheduleTarget.type} onClose={() => setScheduleTarget(null)} />}
    </div>
  );
}
