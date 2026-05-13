'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

interface Props { isOpen: boolean; onClose: () => void; onSuccess: () => void; }

export default function AddLeadModal({ isOpen, onClose, onSuccess }: Props) {
  const router = useRouter();
  const [form, setForm] = useState({ name: '', company_name: '', email: '', phone: '', job_title: '', problem_statement: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ draftId: number; usedAI: boolean } | null>(null);

  if (!isOpen) return null;

  function change(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    setForm(p => ({ ...p, [e.target.name]: e.target.value }));
    setError('');
  }

  async function submit(e: { preventDefault(): void }) {
    e.preventDefault();
    if (!form.name.trim() || !form.company_name.trim() || !form.email.trim() || !form.phone.trim()) { setError('Name, company, email and phone are required.'); return; }
    setLoading(true);
    try {
      const res = await fetch('/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setResult({ draftId: data.emailDraftId, usedAI: data.usedAI });
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  }

  function reset() { setForm({ name: '', company_name: '', email: '', phone: '', job_title: '', problem_statement: '' }); setResult(null); setError(''); }
  function close() { reset(); onClose(); }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        {!result ? (
          <>
            <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
              <div>
                <h2 className="text-base font-semibold text-gray-900">Add New Lead</h2>
                <p className="text-xs text-gray-500 mt-0.5">AI will research persona & generate personalised email</p>
              </div>
              <button onClick={close} className="text-gray-400 hover:text-gray-600">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <form onSubmit={submit} className="px-6 py-5 space-y-4">
              {error && <div className="bg-red-50 text-red-700 text-sm px-4 py-3 rounded-lg border border-red-200">{error}</div>}
              {[
                { name: 'name', label: 'Full Name', placeholder: 'John Smith', type: 'text', required: true },
                { name: 'company_name', label: 'Company Name', placeholder: 'Acme Corp', type: 'text', required: true },
                { name: 'email', label: 'Email Address', placeholder: 'john@acme.com', type: 'email', required: true },
                { name: 'phone', label: 'Phone Number', placeholder: '+1 (555) 000-0000', type: 'tel', required: true },
                { name: 'job_title', label: 'Job Title', placeholder: 'Head of Marketing', type: 'text', required: false },
              ].map(f => (
                <div key={f.name}>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    {f.label}{f.required ? ' *' : <span className="text-gray-400 font-normal"> (optional)</span>}
                  </label>
                  <input type={f.type} name={f.name} value={(form as Record<string, string>)[f.name]} onChange={change}
                    placeholder={f.placeholder} disabled={loading}
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent" />
                </div>
              ))}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Problem Statement *</label>
                <textarea name="problem_statement" value={form.problem_statement} onChange={change} rows={3}
                  placeholder="Describe the main challenge or pain point this lead is trying to solve..."
                  disabled={loading}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent resize-none" />
                <p className="text-xs text-gray-400 mt-1">Used by AI for persona research and email personalisation</p>
              </div>
              <div className="pt-2 flex gap-3">
                <button type="button" onClick={close} disabled={loading}
                  className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">Cancel</button>
                <button type="submit" disabled={loading}
                  className="flex-1 px-4 py-2.5 bg-violet-600 text-white rounded-lg text-sm font-medium hover:bg-violet-700 disabled:opacity-60 transition-colors flex items-center justify-center gap-2">
                  {loading ? (<><svg className="animate-spin w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>Researching persona & generating email...</>) : 'Save Lead'}
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="px-6 py-8 text-center">
            <div className="w-14 h-14 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-7 h-7 text-green-600"><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" /></svg>
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-1">Lead Saved!</h3>
            <p className="text-sm text-gray-500 mb-4">Three tracks started in parallel:</p>
            <div className="space-y-2 mb-6 text-left">
              {[
                { color: 'bg-violet-50 text-violet-700', label: result.usedAI ? 'AI persona researched + email personalised' : 'Email draft generated (template — add API key for AI)' },
                { color: 'bg-green-50 text-green-700', label: 'WhatsApp intro message sent (Book Demo / Learn More)' },
                { color: 'bg-blue-50 text-blue-700', label: 'Lead profile stored in CRM' },
              ].map((item, i) => (
                <div key={i} className={`flex items-center gap-2 text-xs px-3 py-2 rounded-lg ${item.color}`}>
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3.5 h-3.5 shrink-0"><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" /></svg>
                  {item.label}
                </div>
              ))}
            </div>
            <div className="flex gap-3">
              <button onClick={reset} className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">Add Another</button>
              <button onClick={() => { close(); router.push('/email-drafts'); }}
                className="flex-1 px-4 py-2.5 bg-violet-600 text-white rounded-lg text-sm font-medium hover:bg-violet-700 transition-colors">Review Email Draft</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
