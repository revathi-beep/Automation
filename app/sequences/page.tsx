'use client';
import { useState, useEffect, useCallback } from 'react';
import WAFlowViewer from '@/components/WAFlowViewer';
import WAFlowEditor from '@/components/WAFlowEditor';

interface Sequence { id: number; name: string; description: string; step_count: number; enrollment_count: number; created_at: string; }
interface Step { id: number; sequence_id: number; channel: 'email' | 'whatsapp'; delay_days: number; subject: string; body: string; }
interface Enrollment { id: number; lead_id: number; lead_name: string; lead_company: string; lead_email: string; current_step: number; status: string; enrolled_at: string; }
interface SequenceDetail { sequence: Sequence; steps: Step[]; enrollments: Enrollment[]; }
interface LeadRow { id: number; name: string; company_name: string; email: string; stage: string; }
interface FlowTemplate { id: number; name: string; description: string; created_at: string; }

interface StepForm { channel: 'email' | 'whatsapp'; delay_days: number; subject: string; body: string; }
const blankStep: StepForm = { channel: 'email', delay_days: 0, subject: '', body: '' };

function rel(d: string) {
  const diff = Date.now() - new Date(d).getTime(), m = Math.floor(diff / 60000), h = Math.floor(m / 60), days = Math.floor(h / 24);
  if (days > 0) return `${days}d ago`; if (h > 0) return `${h}h ago`; if (m > 0) return `${m}m ago`; return 'Just now';
}

export default function SequencesPage() {
  const [sequences, setSequences] = useState<Sequence[]>([]);
  const [detail, setDetail] = useState<SequenceDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [showWAFlow, setShowWAFlow] = useState(false);
  const [customFlows, setCustomFlows] = useState<FlowTemplate[]>([]);
  const [selectedFlowId, setSelectedFlowId] = useState<number | null>(null);

  // New sequence form
  const [showNewSeq, setShowNewSeq] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [savingSeq, setSavingSeq] = useState(false);

  // Edit sequence name/desc
  const [editingHeader, setEditingHeader] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');

  // Step form
  const [showStepForm, setShowStepForm] = useState(false);
  const [editingStep, setEditingStep] = useState<Step | null>(null);
  const [stepForm, setStepForm] = useState<StepForm>(blankStep);
  const [savingStep, setSavingStep] = useState(false);

  // Enroll modal
  const [showEnroll, setShowEnroll] = useState(false);
  const [allLeads, setAllLeads] = useState<LeadRow[]>([]);
  const [enrollSearch, setEnrollSearch] = useState('');
  const [selectedLeads, setSelectedLeads] = useState<Set<number>>(new Set());
  const [enrolling, setEnrolling] = useState(false);

  const loadSequences = useCallback(() => {
    fetch('/api/sequences').then(r => r.json()).then(d => setSequences(Array.isArray(d) ? d : []));
  }, []);

  const loadCustomFlows = useCallback(() => {
    fetch('/api/flow-templates').then(r => r.json()).then(d => setCustomFlows(d.templates ?? []));
  }, []);

  useEffect(() => { loadSequences(); loadCustomFlows(); }, [loadSequences, loadCustomFlows]);

  async function loadDetail(id: number) {
    setShowWAFlow(false);
    setSelectedFlowId(null);
    setLoadingDetail(true);
    const d = await fetch(`/api/sequences/${id}`).then(r => r.json());
    setDetail(d);
    setEditName(d.sequence.name);
    setEditDesc(d.sequence.description);
    setEditingHeader(false);
    setShowStepForm(false);
    setEditingStep(null);
    setLoadingDetail(false);
  }

  async function createSequence() {
    if (!newName.trim()) return;
    setSavingSeq(true);
    const d = await fetch('/api/sequences', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: newName.trim(), description: newDesc.trim() }) }).then(r => r.json());
    setSavingSeq(false);
    setNewName(''); setNewDesc(''); setShowNewSeq(false);
    loadSequences();
    if (d.id) loadDetail(d.id);
  }

  async function saveHeader() {
    if (!detail || !editName.trim()) return;
    await fetch(`/api/sequences/${detail.sequence.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: editName.trim(), description: editDesc.trim() }) });
    loadSequences();
    loadDetail(detail.sequence.id);
    setEditingHeader(false);
  }

  async function deleteSequence() {
    if (!detail || !confirm(`Delete "${detail.sequence.name}"?`)) return;
    await fetch(`/api/sequences/${detail.sequence.id}`, { method: 'DELETE' });
    setDetail(null);
    loadSequences();
  }

  function openAddStep() {
    setEditingStep(null);
    setStepForm(blankStep);
    setShowStepForm(true);
  }

  function openEditStep(step: Step) {
    setEditingStep(step);
    setStepForm({ channel: step.channel, delay_days: step.delay_days, subject: step.subject, body: step.body });
    setShowStepForm(true);
  }

  async function saveStep() {
    if (!detail || !stepForm.body.trim()) return;
    setSavingStep(true);
    if (editingStep) {
      await fetch(`/api/sequence-steps/${editingStep.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(stepForm) });
    } else {
      await fetch(`/api/sequences/${detail.sequence.id}/steps`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(stepForm) });
    }
    setSavingStep(false);
    setShowStepForm(false);
    setEditingStep(null);
    setStepForm(blankStep);
    loadDetail(detail.sequence.id);
    loadSequences();
  }

  async function deleteStep(stepId: number) {
    if (!detail) return;
    await fetch(`/api/sequence-steps/${stepId}`, { method: 'DELETE' });
    loadDetail(detail.sequence.id);
    loadSequences();
  }

  async function openEnrollModal() {
    const leads = await fetch('/api/leads').then(r => r.json());
    setAllLeads(Array.isArray(leads) ? leads.filter((l: LeadRow) => l.stage !== 'archived') : []);
    setSelectedLeads(new Set());
    setEnrollSearch('');
    setShowEnroll(true);
  }

  async function doEnroll() {
    if (!detail || selectedLeads.size === 0) return;
    setEnrolling(true);
    await fetch(`/api/sequences/${detail.sequence.id}/enroll`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lead_ids: Array.from(selectedLeads) }) });
    setEnrolling(false);
    setShowEnroll(false);
    loadDetail(detail.sequence.id);
    loadSequences();
  }

  const enrolledLeadIds = new Set(detail?.enrollments.map(e => e.lead_id) ?? []);
  const filteredEnrollLeads = allLeads.filter(l =>
    !enrolledLeadIds.has(l.id) &&
    (!enrollSearch || l.name.toLowerCase().includes(enrollSearch.toLowerCase()) || l.company_name.toLowerCase().includes(enrollSearch.toLowerCase()))
  );

  return (
    <div className="flex h-full min-h-screen">
      {/* Left: sequence list */}
      <div className="w-72 border-r border-gray-100 bg-white flex flex-col shrink-0">
        <div className="px-4 py-4 border-b border-gray-100 shrink-0">
          <div className="flex items-center justify-between mb-3">
            <h1 className="font-semibold text-gray-900 text-sm">Sequences</h1>
            <button onClick={() => { setShowNewSeq(true); }} className="flex items-center gap-1 px-2.5 py-1.5 bg-violet-600 text-white rounded-lg text-xs font-medium hover:bg-violet-700 transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-3 h-3"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>
              New
            </button>
          </div>
          {showNewSeq && (
            <div className="space-y-2">
              <input
                value={newName}
                onChange={e => setNewName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && createSequence()}
                placeholder="Sequence name *"
                className="w-full px-2.5 py-2 border border-gray-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-violet-500"
                autoFocus
              />
              <input
                value={newDesc}
                onChange={e => setNewDesc(e.target.value)}
                placeholder="Description (optional)"
                className="w-full px-2.5 py-2 border border-gray-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
              <div className="flex gap-2">
                <button onClick={createSequence} disabled={!newName.trim() || savingSeq} className="flex-1 py-1.5 bg-violet-600 text-white rounded-lg text-xs font-medium hover:bg-violet-700 disabled:opacity-50 transition-colors">
                  {savingSeq ? 'Saving...' : 'Create'}
                </button>
                <button onClick={() => { setShowNewSeq(false); setNewName(''); setNewDesc(''); }} className="flex-1 py-1.5 border border-gray-300 text-gray-600 rounded-lg text-xs font-medium hover:bg-gray-50 transition-colors">
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto">
          {/* Section: WhatsApp Flows */}
          <div className="px-4 pt-3 pb-1">
            <p className="text-[9px] font-bold uppercase tracking-widest text-gray-400">WhatsApp Flows</p>
          </div>

          {/* Pinned: Example system flow */}
          <button
            onClick={() => { setShowWAFlow(true); setDetail(null); setSelectedFlowId(null); }}
            className={`w-full text-left px-4 py-3 border-b border-gray-50 transition-colors ${showWAFlow ? 'bg-green-50 border-l-2 border-l-green-500' : 'hover:bg-gray-50'}`}
          >
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-lg bg-green-100 flex items-center justify-center shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="currentColor" className="w-3.5 h-3.5 text-green-600">
                  <path fillRule="evenodd" d="M8 2C4.262 2 1 4.57 1 8c0 1.86.938 3.49 2.385 4.593L2.5 14.5l2.184-.727A7.45 7.45 0 0 0 8 14c3.738 0 7-2.57 7-6s-3.262-6-7-6Z" clipRule="evenodd" />
                </svg>
              </span>
              <div className="min-w-0 flex-1">
                <p className={`text-xs font-semibold truncate ${showWAFlow ? 'text-green-800' : 'text-gray-800'}`}>WhatsApp Automation</p>
                <p className="text-[10px] text-gray-400">Example template · read-only</p>
              </div>
              <span className="text-[9px] px-1.5 py-0.5 bg-gray-100 text-gray-500 rounded-full font-semibold shrink-0">Template</span>
            </div>
          </button>

          {/* Custom editable flows */}
          {customFlows.map(flow => {
            const isSelected = selectedFlowId === flow.id;
            return (
              <button
                key={flow.id}
                onClick={() => { setSelectedFlowId(flow.id); setShowWAFlow(false); setDetail(null); }}
                className={`w-full text-left px-4 py-3 border-b border-gray-50 transition-colors ${isSelected ? 'bg-green-50 border-l-2 border-l-green-500' : 'hover:bg-gray-50'}`}
              >
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-green-50 border border-green-100 flex items-center justify-center shrink-0">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3 h-3 text-green-600">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" />
                    </svg>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={`text-xs font-semibold truncate ${isSelected ? 'text-green-800' : 'text-gray-800'}`}>{flow.name}</p>
                    <p className="text-[10px] text-gray-400">{rel(flow.created_at)}</p>
                  </div>
                  <span className="text-[9px] px-1.5 py-0.5 bg-green-100 text-green-700 rounded-full font-semibold shrink-0">Editable</span>
                </div>
              </button>
            );
          })}

          {/* Divider */}
          <div className="px-4 pt-4 pb-1">
            <p className="text-[9px] font-bold uppercase tracking-widest text-gray-400">Email / Drip Sequences</p>
          </div>

          {sequences.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <p className="text-xs text-gray-400">No sequences yet.</p>
              <p className="text-xs text-gray-300 mt-1">Click New to create one.</p>
            </div>
          ) : sequences.map(seq => {
            const isSelected = detail?.sequence.id === seq.id;
            return (
              <button
                key={seq.id}
                onClick={() => loadDetail(seq.id)}
                className={`w-full text-left px-4 py-3.5 border-b border-gray-50 transition-colors ${isSelected ? 'bg-violet-50 border-l-2 border-l-violet-500' : 'hover:bg-gray-50'}`}
              >
                <p className={`text-sm font-medium truncate ${isSelected ? 'text-violet-900' : 'text-gray-800'}`}>{seq.name}</p>
                {seq.description && <p className="text-xs text-gray-400 truncate mt-0.5">{seq.description}</p>}
                <div className="flex items-center gap-3 mt-1.5">
                  <span className="text-[10px] text-gray-400">{seq.step_count} step{seq.step_count !== 1 ? 's' : ''}</span>
                  <span className="text-[10px] text-gray-400">{seq.enrollment_count} lead{seq.enrollment_count !== 1 ? 's' : ''}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: detail panel */}
      <div className="flex-1 overflow-hidden bg-gray-50 flex flex-col">
        {showWAFlow ? (
          <WAFlowViewer
            onDuplicated={(newId) => {
              loadCustomFlows();
              setShowWAFlow(false);
              setSelectedFlowId(newId);
            }}
          />
        ) : selectedFlowId != null ? (
          <WAFlowEditor
            flowId={selectedFlowId}
            onRenamed={loadCustomFlows}
            onDelete={() => { setSelectedFlowId(null); loadCustomFlows(); }}
          />
        ) : loadingDetail ? (
          <div className="flex items-center justify-center h-full">
            <svg className="animate-spin w-5 h-5 text-gray-300" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
          </div>
        ) : !detail ? (
          <div className="flex flex-col items-center justify-center h-full gap-3 text-center px-8">
            <div className="w-14 h-14 bg-violet-100 rounded-2xl flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-7 h-7 text-violet-500">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
              </svg>
            </div>
            <p className="text-sm font-medium text-gray-500">Select a sequence to view or edit</p>
            <p className="text-xs text-gray-400">Or create a new one with the button on the left</p>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto">
          <div className="p-8 max-w-3xl">
            {/* Sequence header */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-6">
              {editingHeader ? (
                <div className="space-y-3">
                  <input value={editName} onChange={e => setEditName(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-violet-500" placeholder="Sequence name" />
                  <textarea value={editDesc} onChange={e => setEditDesc(e.target.value)} rows={2} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none" placeholder="Description (optional)" />
                  <div className="flex gap-2">
                    <button onClick={saveHeader} disabled={!editName.trim()} className="px-4 py-2 bg-violet-600 text-white rounded-lg text-xs font-medium hover:bg-violet-700 disabled:opacity-50 transition-colors">Save</button>
                    <button onClick={() => setEditingHeader(false)} className="px-4 py-2 border border-gray-300 text-gray-600 rounded-lg text-xs font-medium hover:bg-gray-50 transition-colors">Cancel</button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <h2 className="text-xl font-bold text-gray-900">{detail.sequence.name}</h2>
                    {detail.sequence.description && <p className="text-sm text-gray-500 mt-1">{detail.sequence.description}</p>}
                    <div className="flex items-center gap-4 mt-2">
                      <span className="text-xs text-gray-400">{detail.steps.length} steps</span>
                      <span className="text-xs text-gray-400">{detail.enrollments.length} leads enrolled</span>
                      <span className="text-xs text-gray-400">Created {rel(detail.sequence.created_at)}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 ml-4">
                    <button onClick={() => setEditingHeader(true)} className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors" title="Edit">
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" /></svg>
                    </button>
                    <button onClick={deleteSequence} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Delete sequence">
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" /></svg>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Steps */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-6">
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-sm font-semibold text-gray-900">Steps</h3>
                <button onClick={openAddStep} className="flex items-center gap-1.5 px-3 py-1.5 bg-violet-600 text-white rounded-lg text-xs font-medium hover:bg-violet-700 transition-colors">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3 h-3"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" /></svg>
                  Add Step
                </button>
              </div>

              {detail.steps.length === 0 && !showStepForm ? (
                <div className="text-center py-8 border-2 border-dashed border-gray-100 rounded-xl">
                  <p className="text-xs text-gray-400">No steps yet. Add an email or WhatsApp message step.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {detail.steps.map((step, i) => (
                    <div key={step.id}>
                      {/* Timeline connector */}
                      {i > 0 && (
                        <div className="flex items-center gap-3 px-3 py-1">
                          <div className="w-6 flex justify-center">
                            <div className="w-0.5 h-4 bg-gray-200" />
                          </div>
                          <span className="text-xs text-gray-400">
                            {step.delay_days === detail.steps[i - 1].delay_days
                              ? 'Same day'
                              : `+${step.delay_days - detail.steps[i - 1].delay_days}d later`}
                          </span>
                        </div>
                      )}
                      <div className="flex gap-3 items-start">
                        {/* Day badge */}
                        <div className="w-14 shrink-0 text-center pt-3">
                          <span className="text-[10px] font-bold text-gray-400 uppercase">Day</span>
                          <p className="text-lg font-bold text-gray-700 leading-none">{step.delay_days}</p>
                        </div>
                        {/* Step card */}
                        <div className="flex-1 bg-gray-50 rounded-xl border border-gray-100 p-4">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${step.channel === 'email' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'}`}>
                                {step.channel === 'email' ? '✉ Email' : '💬 WhatsApp'}
                              </span>
                              {step.channel === 'email' && step.subject && (
                                <span className="text-xs font-medium text-gray-700">"{step.subject}"</span>
                              )}
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button onClick={() => openEditStep(step)} className="p-1.5 text-gray-400 hover:text-violet-600 hover:bg-violet-50 rounded-lg transition-colors">
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3.5 h-3.5"><path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" /></svg>
                              </button>
                              <button onClick={() => deleteStep(step.id)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3.5 h-3.5"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                              </button>
                            </div>
                          </div>
                          <p className="text-xs text-gray-600 mt-2 line-clamp-3 leading-relaxed whitespace-pre-wrap">{step.body}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Step form */}
              {showStepForm && (
                <div className="mt-4 bg-violet-50 border border-violet-100 rounded-xl p-4 space-y-3">
                  <p className="text-xs font-semibold text-violet-800">{editingStep ? 'Edit Step' : 'New Step'}</p>

                  {/* Channel toggle */}
                  <div className="flex gap-2">
                    {(['email', 'whatsapp'] as const).map(ch => (
                      <button
                        key={ch}
                        onClick={() => setStepForm(f => ({ ...f, channel: ch, subject: ch === 'whatsapp' ? '' : f.subject }))}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${stepForm.channel === ch ? (ch === 'email' ? 'bg-blue-600 text-white' : 'bg-green-600 text-white') : 'bg-white border border-gray-300 text-gray-600 hover:bg-gray-50'}`}
                      >
                        {ch === 'email' ? '✉ Email' : '💬 WhatsApp'}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-3">
                    <label className="text-xs text-gray-600 whitespace-nowrap">Send on Day</label>
                    <input
                      type="number"
                      min={0}
                      value={stepForm.delay_days}
                      onChange={e => setStepForm(f => ({ ...f, delay_days: parseInt(e.target.value) || 0 }))}
                      className="w-20 px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-violet-500"
                    />
                    <span className="text-xs text-gray-400">after enrollment</span>
                  </div>

                  {stepForm.channel === 'email' && (
                    <input
                      value={stepForm.subject}
                      onChange={e => setStepForm(f => ({ ...f, subject: e.target.value }))}
                      placeholder="Subject line (e.g. Quick question about {{company}})"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-violet-500"
                    />
                  )}

                  <textarea
                    value={stepForm.body}
                    onChange={e => setStepForm(f => ({ ...f, body: e.target.value }))}
                    rows={5}
                    placeholder={stepForm.channel === 'email'
                      ? 'Hi {{name}},\n\nYour message here...\n\n— PatternLab Team'
                      : 'Hi {{name}}, just following up from PatternLab...'
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none font-mono leading-relaxed"
                  />

                  <div className="bg-white rounded-lg px-3 py-2 border border-violet-100">
                    <p className="text-[10px] text-violet-600 font-semibold mb-0.5">Placeholders</p>
                    <p className="text-[10px] text-violet-500">
                      {'{{name}}'} · {'{{company}}'} · {'{{problem}}'} — auto-filled per lead
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={saveStep}
                      disabled={savingStep || !stepForm.body.trim()}
                      className="px-4 py-2 bg-violet-600 text-white rounded-lg text-xs font-medium hover:bg-violet-700 disabled:opacity-50 transition-colors"
                    >
                      {savingStep ? 'Saving...' : editingStep ? 'Save Changes' : 'Add Step'}
                    </button>
                    <button
                      onClick={() => { setShowStepForm(false); setEditingStep(null); setStepForm(blankStep); }}
                      className="px-4 py-2 border border-gray-300 text-gray-600 rounded-lg text-xs font-medium hover:bg-gray-50 transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Enrolled Leads */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-gray-900">Enrolled Leads ({detail.enrollments.length})</h3>
                <button
                  onClick={openEnrollModal}
                  className="flex items-center gap-1.5 px-3 py-1.5 border border-violet-200 text-violet-700 rounded-lg text-xs font-medium hover:bg-violet-50 transition-colors"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3.5 h-3.5"><path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" /></svg>
                  Enroll Leads
                </button>
              </div>

              {detail.enrollments.length === 0 ? (
                <div className="text-center py-8 border-2 border-dashed border-gray-100 rounded-xl">
                  <p className="text-xs text-gray-400">No leads enrolled yet.</p>
                  <p className="text-xs text-gray-300 mt-1">Click &quot;Enroll Leads&quot; to add leads to this sequence.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {detail.enrollments.map(e => (
                    <div key={e.id} className="flex items-center gap-3 px-4 py-3 bg-gray-50 rounded-xl border border-gray-100">
                      <div className="w-7 h-7 bg-violet-100 rounded-full flex items-center justify-center shrink-0">
                        <span className="text-[10px] font-bold text-violet-700">{e.lead_name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-gray-800 truncate">{e.lead_name}</p>
                        <p className="text-xs text-gray-500 truncate">{e.lead_company}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${e.status === 'active' ? 'bg-green-50 text-green-700' : e.status === 'completed' ? 'bg-blue-50 text-blue-700' : 'bg-gray-100 text-gray-500'}`}>
                          {e.status}
                        </span>
                        <p className="text-[10px] text-gray-400 mt-0.5">{rel(e.enrolled_at)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          </div>
        )}
      </div>

      {/* Enroll Leads Modal */}
      {showEnroll && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
              <div>
                <h2 className="text-sm font-semibold text-gray-900">Enroll Leads</h2>
                <p className="text-xs text-gray-500 mt-0.5">into &quot;{detail?.sequence.name}&quot;</p>
              </div>
              <button onClick={() => setShowEnroll(false)} className="text-gray-400 hover:text-gray-600">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <div className="px-4 py-3 border-b border-gray-100 shrink-0">
              <input
                value={enrollSearch}
                onChange={e => setEnrollSearch(e.target.value)}
                placeholder="Search leads..."
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-2">
              {filteredEnrollLeads.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-6">
                  {enrollSearch ? 'No leads match your search.' : 'All available leads are already enrolled.'}
                </p>
              ) : filteredEnrollLeads.map(lead => (
                <label key={lead.id} className="flex items-center gap-3 py-2.5 border-b border-gray-50 cursor-pointer hover:bg-gray-50 px-1 rounded-lg">
                  <input
                    type="checkbox"
                    checked={selectedLeads.has(lead.id)}
                    onChange={e => {
                      const next = new Set(selectedLeads);
                      e.target.checked ? next.add(lead.id) : next.delete(lead.id);
                      setSelectedLeads(next);
                    }}
                    className="w-4 h-4 rounded border-gray-300 text-violet-600 focus:ring-violet-500"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800">{lead.name}</p>
                    <p className="text-xs text-gray-500">{lead.company_name}</p>
                  </div>
                  <span className="text-xs text-gray-400 capitalize">{lead.stage.replace('_', ' ')}</span>
                </label>
              ))}
            </div>

            <div className="px-6 py-4 border-t border-gray-100 shrink-0 flex items-center gap-3">
              <button onClick={() => setShowEnroll(false)} className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">
                Cancel
              </button>
              <button
                onClick={doEnroll}
                disabled={selectedLeads.size === 0 || enrolling}
                className="ml-auto px-5 py-2 bg-violet-600 text-white rounded-lg text-sm font-medium hover:bg-violet-700 disabled:opacity-50 transition-colors"
              >
                {enrolling ? 'Enrolling...' : `Enroll ${selectedLeads.size} Lead${selectedLeads.size !== 1 ? 's' : ''}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
