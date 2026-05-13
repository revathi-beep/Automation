'use client';
import { useEffect, useState } from 'react';
import { PipelineLead, LeadStage } from '@/lib/types';
import AddLeadModal from '@/components/AddLeadModal';

const COLUMNS: { key: LeadStage; label: string; top: string; dot: string; dropBg: string; dropBorder: string }[] = [
  { key: 'new',            label: 'New',            top: 'border-t-gray-400',   dot: 'bg-gray-400',   dropBg: 'bg-gray-50',   dropBorder: 'border-gray-300'   },
  { key: 'pending_review', label: 'Pending Review', top: 'border-t-amber-400',  dot: 'bg-amber-400',  dropBg: 'bg-amber-50',  dropBorder: 'border-amber-300'  },
  { key: 'draft_rejected', label: 'Needs Revision', top: 'border-t-red-400',    dot: 'bg-red-400',    dropBg: 'bg-red-50',    dropBorder: 'border-red-300'    },
  { key: 'email_sent',     label: 'Email Sent',     top: 'border-t-blue-400',   dot: 'bg-blue-400',   dropBg: 'bg-blue-50',   dropBorder: 'border-blue-300'   },
  { key: 'replied',        label: 'Replied',        top: 'border-t-green-500',  dot: 'bg-green-500',  dropBg: 'bg-green-50',  dropBorder: 'border-green-300'  },
  { key: 'sdr_assigned',   label: 'SDR Assigned',   top: 'border-t-violet-500', dot: 'bg-violet-500', dropBg: 'bg-violet-50', dropBorder: 'border-violet-300' },
];

function rel(d: string) {
  const diff = Date.now() - new Date(d).getTime();
  const m = Math.floor(diff / 60000), h = Math.floor(m / 60), days = Math.floor(h / 24);
  if (days > 0) return `${days}d`; if (h > 0) return `${h}h`; if (m > 0) return `${m}m`; return 'now';
}

export default function PipelinePage() {
  const [leads, setLeads] = useState<PipelineLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState<LeadStage | null>(null);

  function load() {
    fetch('/api/pipeline').then(r => r.json()).then(d => setLeads(Array.isArray(d) ? d : [])).finally(() => setLoading(false));
  }
  useEffect(() => { load(); }, []);

  async function moveToStage(leadId: number, toStage: LeadStage) {
    setLeads(prev => prev.map(l => l.id === leadId ? { ...l, stage: toStage } : l));
    await fetch(`/api/leads/${leadId}/stage`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stage: toStage }),
    }).catch(() => load());
  }

  function onDragStart(e: React.DragEvent, lead: PipelineLead) {
    e.dataTransfer.setData('leadId', String(lead.id));
    e.dataTransfer.setData('fromStage', lead.stage);
    e.dataTransfer.effectAllowed = 'move';
    setDraggingId(lead.id);
  }

  function onDragOver(e: React.DragEvent, stage: LeadStage) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOver(stage);
  }

  function onDrop(e: React.DragEvent, toStage: LeadStage) {
    e.preventDefault();
    const leadId = parseInt(e.dataTransfer.getData('leadId'));
    const fromStage = e.dataTransfer.getData('fromStage') as LeadStage;
    if (leadId && fromStage !== toStage) moveToStage(leadId, toStage);
    setDraggingId(null);
    setDragOver(null);
  }

  function onDragLeave(e: React.DragEvent, stage: LeadStage) {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setDragOver(prev => prev === stage ? null : prev);
    }
  }

  const byStage = (stage: LeadStage) => leads.filter(l => l.stage === stage);

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Pipeline</h1>
          <p className="text-gray-500 text-sm mt-1">Drag cards between columns to move leads through stages</p>
        </div>
        <button onClick={() => setShowModal(true)} className="flex items-center gap-2 bg-violet-600 text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-violet-700 transition-colors shadow-sm">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>
          Add Lead
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-gray-400">
          <svg className="animate-spin w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
        </div>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-8">
          {COLUMNS.map(col => {
            const colLeads = byStage(col.key);
            const isOver = dragOver === col.key;
            return (
              <div
                key={col.key}
                className="flex-shrink-0 w-60"
                onDragOver={e => onDragOver(e, col.key)}
                onDrop={e => onDrop(e, col.key)}
                onDragLeave={e => onDragLeave(e, col.key)}
              >
                <div className={`rounded-xl border-t-4 ${col.top} border shadow-sm transition-all duration-150 ${isOver ? 'border-violet-300 shadow-lg scale-[1.01]' : 'border-gray-100'}`}>
                  {/* Column header */}
                  <div className="px-4 py-3 border-b border-gray-50 flex items-center justify-between bg-white rounded-t-xl">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${col.dot}`} />
                      <span className="text-xs font-semibold text-gray-700">{col.label}</span>
                    </div>
                    <span className="text-xs font-bold text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded-full">{colLeads.length}</span>
                  </div>

                  {/* Drop zone */}
                  <div className={`p-2.5 space-y-2 min-h-[140px] rounded-b-xl transition-colors duration-150 ${isOver ? `${col.dropBg} border-2 border-dashed ${col.dropBorder}` : 'bg-white'}`}>
                    {colLeads.length === 0 ? (
                      <div className={`flex items-center justify-center h-20 rounded-lg border-2 border-dashed transition-colors ${isOver ? `${col.dropBorder} text-violet-500` : 'border-gray-100 text-gray-300'}`}>
                        <span className="text-xs font-medium">{isOver ? 'Drop here' : 'Empty'}</span>
                      </div>
                    ) : colLeads.map(lead => (
                      <div
                        key={lead.id}
                        draggable
                        onDragStart={e => onDragStart(e, lead)}
                        onDragEnd={() => { setDraggingId(null); setDragOver(null); }}
                        className={`bg-white rounded-xl p-3 border select-none transition-all duration-150 ${
                          draggingId === lead.id
                            ? 'opacity-40 rotate-1 scale-95 shadow-xl border-violet-300 cursor-grabbing'
                            : 'cursor-grab border-gray-100 shadow-sm hover:shadow-md hover:border-violet-200 active:cursor-grabbing'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1 mb-0.5">
                          <p className="text-xs font-semibold text-gray-900 truncate flex-1">{lead.name}</p>
                          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3 h-3 text-gray-300 shrink-0 mt-0.5">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 9h16.5m-16.5 6.75h16.5" />
                          </svg>
                        </div>
                        <p className="text-[11px] text-gray-500 truncate">{lead.company_name}</p>
                        {lead.industry && <p className="text-[10px] text-violet-500 mt-1 truncate">{lead.industry}</p>}
                        <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-gray-50">
                          {lead.wa_enrolled === 1 ? (
                            <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${lead.wa_response === 'book_demo' ? 'bg-green-50 text-green-600' : lead.wa_response === 'learn_more' ? 'bg-blue-50 text-blue-600' : 'bg-gray-100 text-gray-500'}`}>
                              {lead.wa_response === 'book_demo' ? 'Demo ✓' : lead.wa_response === 'learn_more' ? 'Info ✓' : 'WA'}
                            </span>
                          ) : <span />}
                          <span className="text-[10px] text-gray-400">{rel(lead.created_at)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <AddLeadModal isOpen={showModal} onClose={() => setShowModal(false)} onSuccess={load} />
    </div>
  );
}
