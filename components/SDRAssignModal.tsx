'use client';
import { useState } from 'react';
import { Lead } from '@/lib/types';

interface Props { lead: Lead | null; isOpen: boolean; onClose: () => void; onSuccess: () => void; }

export default function SDRAssignModal({ lead, isOpen, onClose, onSuccess }: Props) {
  const [sdr, setSdr] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen || !lead) return null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!sdr.trim()) { setError('SDR name is required'); return; }
    setLoading(true);
    try {
      const res = await fetch(`/api/leads/${lead!.id}/assign-sdr`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ assigned_sdr: sdr, sdr_notes: notes }) });
      if (!res.ok) throw new Error('Failed');
      setSdr(''); setNotes('');
      onSuccess(); onClose();
    } catch { setError('Failed to assign SDR'); }
    finally { setLoading(false); }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <div>
            <h2 className="text-base font-semibold text-gray-900">Assign SDR</h2>
            <p className="text-xs text-gray-500 mt-0.5">{lead.name} · {lead.company_name}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
        <form onSubmit={submit} className="px-6 py-5 space-y-4">
          {error && <div className="bg-red-50 text-red-700 text-sm px-4 py-3 rounded-lg border border-red-200">{error}</div>}
          <div className="bg-green-50 border border-green-200 rounded-lg px-4 py-3">
            <p className="text-xs font-semibold text-green-700 mb-1">Lead replied to email</p>
            <p className="text-xs text-green-800">{lead.problem_statement}</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Assigned SDR *</label>
            <input value={sdr} onChange={e => setSdr(e.target.value)} placeholder="e.g. Sarah Johnson"
              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Initial SDR Notes</label>
            <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={3}
              placeholder="Initial context, next steps, talking points..."
              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none" />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="flex-1 px-4 py-2.5 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50">Cancel</button>
            <button type="submit" disabled={loading} className="flex-1 px-4 py-2.5 bg-violet-600 text-white rounded-lg text-sm font-medium hover:bg-violet-700 disabled:opacity-60 transition-colors">
              {loading ? 'Assigning...' : 'Assign SDR'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
