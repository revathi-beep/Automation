'use client';
import { useState, useEffect } from 'react';

interface ResearchData {
  overview?: string;
  founded?: string;
  manufacturing_type?: string;
  working_hours?: string;
  manufacturing_units?: string;
  industry?: string;
  employees?: string;
  headquarters?: string;
  note?: string;
  error?: string;
}

interface Props {
  company: string | null;
  onClose: () => void;
}

const FIELDS: { key: keyof ResearchData; label: string; icon: string }[] = [
  { key: 'founded',            label: 'Founded',              icon: '📅' },
  { key: 'industry',           label: 'Industry',             icon: '🏭' },
  { key: 'manufacturing_type', label: 'Manufacturing Type',   icon: '⚙️' },
  { key: 'working_hours',      label: 'Working Hours',        icon: '🕐' },
  { key: 'manufacturing_units',label: 'Facilities / Units',   icon: '🏗️' },
  { key: 'employees',          label: 'Employees',            icon: '👥' },
  { key: 'headquarters',       label: 'Headquarters',         icon: '📍' },
];

export default function CompanyResearchModal({ company, onClose }: Props) {
  const [data, setData] = useState<ResearchData | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState('');

  useEffect(() => {
    if (!company) return;
    setData(null); setFetchError(''); setLoading(true);
    fetch('/api/company-research', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ company }),
    })
      .then(r => r.json())
      .then(d => { if (d.error && !d.overview) setFetchError(d.error); else setData(d); })
      .catch(() => setFetchError('Failed to connect. Please try again.'))
      .finally(() => setLoading(false));
  }, [company]);

  if (!company) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[85vh] flex flex-col">

        {/* Header */}
        <div className="flex items-start justify-between px-6 py-4 border-b border-gray-100 shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-violet-500">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21" />
              </svg>
              <h2 className="text-base font-semibold text-gray-900">Company Research</h2>
            </div>
            <p className="text-sm text-gray-500 mt-0.5">{company}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 mt-0.5">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {loading && (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <svg className="animate-spin w-7 h-7 text-violet-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              <p className="text-sm text-gray-400">Researching <span className="font-medium text-gray-600">{company}</span>...</p>
            </div>
          )}

          {fetchError && !loading && (
            <div className="bg-red-50 border border-red-100 text-red-700 text-sm px-4 py-3 rounded-xl">{fetchError}</div>
          )}

          {data && !loading && (
            <div className="space-y-5">
              {data.overview && (
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Overview</p>
                  <p className="text-sm text-gray-700 leading-relaxed bg-gray-50 rounded-xl px-4 py-3">{data.overview}</p>
                </div>
              )}

              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Company Info</p>
                <div className="grid grid-cols-2 gap-2.5">
                  {FIELDS.map(f => (
                    <div key={f.key} className="bg-gray-50 rounded-xl px-3.5 py-3">
                      <p className="text-xs text-gray-400 mb-1">{f.icon} {f.label}</p>
                      <p className="text-xs font-semibold text-gray-800 leading-snug">{(data as Record<string,string>)[f.key] || 'Unknown'}</p>
                    </div>
                  ))}
                </div>
              </div>

              {data.note && (
                <div className="bg-amber-50 border border-amber-100 rounded-xl px-4 py-3">
                  <p className="text-xs text-amber-700">{data.note}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
