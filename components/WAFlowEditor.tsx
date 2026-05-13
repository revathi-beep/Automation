'use client';
import { useState, useEffect, useCallback } from 'react';

interface BtnStoreAs { field: string; value: string; }
interface FlowBtn { value: string; label: string; next: string; storeAs?: BtnStoreAs; }
interface FlowNode {
  node_key: string; name: string; stage: number;
  message: string; buttons: FlowBtn[];
  awaits_free_text: boolean;
  free_text_prompt: string; free_text_field: string; free_text_next: string;
  free_text_fallback: string | null;
  no_reply_hours: number | null; no_reply_next: string | null;
  is_terminal: boolean; delay_hours: number | null; sort_order: number;
}
interface FlowTemplate { id: number; name: string; description: string; created_at: string; }

interface Props {
  flowId: number;
  onDelete: () => void;
  onRenamed: () => void;
}

const STAGE_LABELS: Record<number, string> = {
  1: 'Awareness', 2: 'Pain Recognition', 3: 'Education',
  4: 'Social Proof', 5: 'Personalisation', 6: 'Assessment', 7: 'Commitment',
};
const STAGE_COLORS: Record<number, { bg: string; badge: string; border: string }> = {
  1: { bg: 'bg-blue-50',   badge: 'bg-blue-100 text-blue-700',    border: 'border-blue-200' },
  2: { bg: 'bg-orange-50', badge: 'bg-orange-100 text-orange-700', border: 'border-orange-200' },
  3: { bg: 'bg-purple-50', badge: 'bg-purple-100 text-purple-700', border: 'border-purple-200' },
  4: { bg: 'bg-yellow-50', badge: 'bg-yellow-100 text-yellow-700', border: 'border-yellow-200' },
  5: { bg: 'bg-pink-50',   badge: 'bg-pink-100 text-pink-700',    border: 'border-pink-200' },
  6: { bg: 'bg-green-50',  badge: 'bg-green-100 text-green-700',  border: 'border-green-200' },
  7: { bg: 'bg-gray-50',   badge: 'bg-gray-100 text-gray-600',    border: 'border-gray-200' },
};

function safeC(stage: number) { return STAGE_COLORS[stage] ?? STAGE_COLORS[1]; }

export default function WAFlowEditor({ flowId, onDelete, onRenamed }: Props) {
  const [template, setTemplate] = useState<FlowTemplate | null>(null);
  const [nodes, setNodes] = useState<FlowNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [draft, setDraft] = useState<FlowNode | null>(null);
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [stageFilter, setStageFilter] = useState<number | 'all'>('all');
  const [flash, setFlash] = useState<string | null>(null);
  const [editingName, setEditingName] = useState(false);
  const [nameVal, setNameVal] = useState('');
  const [showAddNode, setShowAddNode] = useState(false);
  const [newKey, setNewKey] = useState('');
  const [newName, setNewName] = useState('');
  const [addingNode, setAddingNode] = useState(false);
  const [optimizing, setOptimizing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/flow-templates/${flowId}`);
    if (res.ok) {
      const d = await res.json();
      setTemplate(d.template);
      setNodes(d.nodes);
      setNameVal(d.template.name);
    }
    setLoading(false);
  }, [flowId]);

  useEffect(() => { load(); }, [load]);

  const allKeys = nodes.map(n => n.node_key);

  const startEdit = (node: FlowNode) => {
    setDraft({
      ...node,
      buttons: node.buttons.map(b => ({ ...b, storeAs: b.storeAs ? { ...b.storeAs } : undefined })),
      free_text_fallback: node.free_text_fallback ?? null,
    });
    setEditingKey(node.node_key);
  };
  const cancelEdit = () => { setEditingKey(null); setDraft(null); };

  const saveNode = async () => {
    if (!draft) return;
    setSaving(true);
    const res = await fetch(`/api/flow-templates/${flowId}/nodes/${draft.node_key}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(draft),
    });
    if (res.ok) {
      const { node } = await res.json();
      setNodes(prev => prev.map(n => n.node_key === draft.node_key ? node : n));
      setEditingKey(null);
      setDraft(null);
    }
    setSaving(false);
  };

  const deleteNode = async (key: string, name: string) => {
    if (!confirm(`Delete node "${name}"?\n\nButtons in other nodes that point to "${key}" will not be auto-updated.`)) return;
    await fetch(`/api/flow-templates/${flowId}/nodes/${key}`, { method: 'DELETE' });
    setNodes(prev => prev.filter(n => n.node_key !== key));
    if (editingKey === key) { setEditingKey(null); setDraft(null); }
  };

  const saveName = async () => {
    if (!nameVal.trim()) return;
    await fetch(`/api/flow-templates/${flowId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: nameVal.trim(), description: template?.description ?? '' }),
    });
    setTemplate(prev => prev ? { ...prev, name: nameVal.trim() } : prev);
    setEditingName(false);
    onRenamed();
  };

  const handleDelete = async () => {
    if (!confirm(`Delete flow "${template?.name}"? This cannot be undone.`)) return;
    await fetch(`/api/flow-templates/${flowId}`, { method: 'DELETE' });
    onDelete();
  };

  const addNode = async () => {
    if (!newKey.trim() || !newName.trim()) return;
    setAddingNode(true);
    const res = await fetch(`/api/flow-templates/${flowId}/nodes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ node_key: newKey.trim(), name: newName.trim(), stage: 1, message: 'Enter your message here...', sort_order: nodes.length }),
    });
    if (res.ok) {
      const { node } = await res.json();
      setNodes(prev => [...prev, node]);
      setShowAddNode(false); setNewKey(''); setNewName('');
      setTimeout(() => {
        document.getElementById(`en-${node.node_key}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setFlash(node.node_key); setTimeout(() => setFlash(null), 1800);
      }, 80);
    }
    setAddingNode(false);
  };

  const jumpTo = (key: string) => {
    setStageFilter('all');
    setTimeout(() => {
      document.getElementById(`en-${key}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setFlash(key); setTimeout(() => setFlash(null), 1800);
    }, 60);
  };

  const toggleExpand = (key: string) => {
    setExpanded(prev => { const s = new Set(prev); s.has(key) ? s.delete(key) : s.add(key); return s; });
  };

  const setBtn = (i: number, patch: Partial<FlowBtn>) =>
    setDraft(d => { if (!d) return d; const b = [...d.buttons]; b[i] = { ...b[i], ...patch }; return { ...d, buttons: b }; });

  const visible = nodes.filter(n => stageFilter === 'all' || n.stage === stageFilter);

  if (loading) return (
    <div className="flex items-center justify-center h-full">
      <svg className="animate-spin w-5 h-5 text-gray-300" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
      </svg>
    </div>
  );

  return (
    <div className="flex flex-col h-full overflow-hidden bg-gray-50">

      {/* ── Header ── */}
      <div className="flex items-center gap-3 px-6 py-4 border-b border-gray-100 bg-white shrink-0">
        {editingName ? (
          <div className="flex items-center gap-2 flex-1">
            <input
              value={nameVal} onChange={e => setNameVal(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && saveName()}
              className="flex-1 px-2.5 py-1.5 border border-gray-300 rounded-lg text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-violet-500"
              autoFocus
            />
            <button onClick={saveName} className="px-3 py-1.5 bg-violet-600 text-white rounded-lg text-xs font-medium hover:bg-violet-700">Save</button>
            <button onClick={() => { setEditingName(false); setNameVal(template?.name ?? ''); }} className="px-3 py-1.5 border border-gray-300 text-gray-600 rounded-lg text-xs font-medium hover:bg-gray-50">Cancel</button>
          </div>
        ) : (
          <>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm font-semibold text-gray-900 truncate">{template?.name}</h2>
                <button onClick={() => setEditingName(true)} className="text-gray-400 hover:text-gray-600 shrink-0" title="Rename">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3.5 h-3.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" />
                  </svg>
                </button>
              </div>
              <p className="text-xs text-gray-400 mt-0.5">{nodes.length} nodes · editable WhatsApp flow</p>
            </div>
            <button
              onClick={() => setShowAddNode(v => !v)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-violet-600 text-white rounded-lg text-xs font-medium hover:bg-violet-700 transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3 h-3">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>
              Add Node
            </button>
            <button onClick={handleDelete} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Delete flow">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
              </svg>
            </button>
          </>
        )}
      </div>

      {/* ── Add node panel ── */}
      {showAddNode && (
        <div className="px-6 py-3 bg-violet-50 border-b border-violet-100 shrink-0">
          <p className="text-xs font-semibold text-violet-800 mb-2">New Node</p>
          <div className="flex gap-2 items-center flex-wrap">
            <input
              value={newKey}
              onChange={e => setNewKey(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_'))}
              placeholder="node_key (e.g. follow_up_1)"
              className="w-52 px-2.5 py-1.5 border border-violet-200 rounded-lg text-xs font-mono focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
            <input
              value={newName}
              onChange={e => setNewName(e.target.value)}
              placeholder="Display name"
              className="flex-1 min-w-40 px-2.5 py-1.5 border border-violet-200 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
            <button
              onClick={addNode} disabled={addingNode || !newKey.trim() || !newName.trim()}
              className="px-3 py-1.5 bg-violet-600 text-white rounded-lg text-xs font-medium disabled:opacity-50 hover:bg-violet-700"
            >
              {addingNode ? 'Adding…' : 'Add'}
            </button>
            <button onClick={() => { setShowAddNode(false); setNewKey(''); setNewName(''); }} className="px-3 py-1.5 border border-gray-300 text-gray-600 rounded-lg text-xs font-medium hover:bg-gray-50">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* ── Stage filter ── */}
      <div className="flex items-center gap-1.5 px-6 py-3 border-b border-gray-100 bg-white overflow-x-auto shrink-0">
        <button
          onClick={() => setStageFilter('all')}
          className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${stageFilter === 'all' ? 'bg-gray-800 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
        >
          All ({nodes.length})
        </button>
        {[1,2,3,4,5,6,7].map(s => {
          const c = safeC(s);
          const active = stageFilter === s;
          const count = nodes.filter(n => n.stage === s).length;
          return (
            <button key={s} onClick={() => setStageFilter(s)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${active ? c.badge + ' ring-1 ring-inset ring-current' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
            >
              S{s} · {STAGE_LABELS[s]} ({count})
            </button>
          );
        })}
      </div>

      {/* ── Node cards ── */}
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
        {visible.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <p className="text-sm text-gray-400">No nodes in this stage yet.</p>
            <button onClick={() => setShowAddNode(true)} className="mt-3 text-xs text-violet-600 font-medium hover:text-violet-800">+ Add Node</button>
          </div>
        )}

        {visible.map(node => {
          const c = safeC(node.stage);
          const isEdit = editingKey === node.node_key;
          const isFlash = flash === node.node_key;
          const isExp = expanded.has(node.node_key);

          return (
            <div
              key={node.node_key}
              id={`en-${node.node_key}`}
              className={`bg-white rounded-2xl border shadow-sm transition-all duration-300 ${isFlash ? 'border-violet-400 shadow-violet-100 shadow-lg' : 'border-gray-100'}`}
            >
              {/* Card header */}
              <div className={`flex items-center gap-2.5 px-4 py-3 rounded-t-2xl ${c.bg} border-b ${c.border}`}>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${c.badge}`}>
                  S{node.stage} · {STAGE_LABELS[node.stage] ?? `Stage ${node.stage}`}
                </span>
                <span className="text-xs font-semibold text-gray-800 flex-1 truncate">{node.name}</span>
                <code className="text-[9px] text-gray-400 font-mono bg-white/70 px-1.5 py-0.5 rounded shrink-0">{node.node_key}</code>
                {node.is_terminal && <span className="text-[9px] px-1.5 py-0.5 bg-red-100 text-red-600 rounded-full font-bold shrink-0">TERMINAL</span>}
                {node.delay_hours != null && <span className="text-[9px] px-1.5 py-0.5 bg-amber-100 text-amber-700 rounded-full font-medium shrink-0">⏱ {node.delay_hours / 24}d delay</span>}
                {!isEdit && (
                  <>
                    <button onClick={() => startEdit(node)} className="ml-1 p-1.5 text-gray-400 hover:text-violet-600 hover:bg-violet-50 rounded-lg transition-colors shrink-0" title="Edit node">
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3.5 h-3.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z" />
                      </svg>
                    </button>
                    <button onClick={() => deleteNode(node.node_key, node.name)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors shrink-0" title="Delete node">
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3.5 h-3.5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </>
                )}
              </div>

              {/* ── EDIT MODE ── */}
              {isEdit && draft ? (
                <div className="p-5 space-y-5">

                  {/* Name + Stage */}
                  <div className="flex gap-3">
                    <div className="flex-1">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400 block mb-1.5">Node Name</label>
                      <input
                        value={draft.name}
                        onChange={e => setDraft(d => d ? { ...d, name: e.target.value } : d)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                      />
                    </div>
                    <div className="w-44 shrink-0">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400 block mb-1.5">Stage</label>
                      <select
                        value={draft.stage}
                        onChange={e => setDraft(d => d ? { ...d, stage: parseInt(e.target.value) } : d)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                      >
                        {[1,2,3,4,5,6,7].map(s => <option key={s} value={s}>S{s} · {STAGE_LABELS[s]}</option>)}
                      </select>
                    </div>
                  </div>

                  {/* Message */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Message</label>
                      <div className="flex items-center gap-3">
                        <span className="text-[9px] text-gray-400 font-mono">
                          &#123;&#123;firstName&#125;&#125; &#123;&#123;companyName&#125;&#125; &#123;&#123;industry&#125;&#125; &#123;&#123;painPoint&#125;&#125; &#123;&#123;revenue&#125;&#125; &#123;&#123;otdRate&#125;&#125; &#123;&#123;assessmentDate&#125;&#125;
                        </span>
                        <button
                          onClick={async () => {
                            if (!draft) return;
                            setOptimizing(true);
                            const res = await fetch('/api/agents/optimize-node', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                message: draft.message,
                                node_name: draft.name,
                                stage_label: STAGE_LABELS[draft.stage] ?? `Stage ${draft.stage}`,
                                buttons: draft.buttons,
                                flow_id: flowId,
                                node_key: draft.node_key,
                              }),
                            }).then(r => r.json());
                            if (res.optimized) setDraft(d => d ? { ...d, message: res.optimized } : d);
                            setOptimizing(false);
                          }}
                          disabled={optimizing || !draft.message.trim()}
                          className="flex items-center gap-1 px-2 py-1 bg-violet-50 border border-violet-200 text-violet-700 rounded-lg text-[10px] font-semibold hover:bg-violet-100 disabled:opacity-50 transition-colors shrink-0"
                        >
                          {optimizing ? (
                            <><svg className="animate-spin w-2.5 h-2.5" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>Rewriting…</>
                          ) : <>✨ AI Rewrite</>}
                        </button>
                      </div>
                    </div>
                    <textarea
                      value={draft.message}
                      onChange={e => setDraft(d => d ? { ...d, message: e.target.value } : d)}
                      rows={9}
                      className="w-full px-3 py-2.5 border border-gray-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-violet-500 resize-none font-mono leading-relaxed"
                    />
                  </div>

                  {/* Reply Buttons */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400">Reply Buttons</label>
                      <button
                        onClick={() => setDraft(d => d ? { ...d, buttons: [...d.buttons, { value: String(d.buttons.length + 1), label: 'New Option', next: '' }] } : d)}
                        className="text-[10px] text-violet-600 font-semibold hover:text-violet-800 flex items-center gap-1"
                      >
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3 h-3"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15"/></svg>
                        Add Button
                      </button>
                    </div>
                    <div className="space-y-2">
                      {draft.buttons.map((btn, i) => (
                        <div key={i} className="bg-gray-50 border border-gray-100 rounded-xl p-3 space-y-2.5">
                          <div className="flex gap-2 items-end">
                            <div className="w-14 shrink-0">
                              <label className="text-[9px] text-gray-400 font-semibold block mb-1">Value</label>
                              <input
                                value={btn.value}
                                onChange={e => setBtn(i, { value: e.target.value })}
                                className="w-full px-2 py-1.5 border border-gray-200 rounded-lg text-xs font-mono focus:outline-none focus:ring-1 focus:ring-violet-400"
                              />
                            </div>
                            <div className="flex-1">
                              <label className="text-[9px] text-gray-400 font-semibold block mb-1">Label shown to user</label>
                              <input
                                value={btn.label}
                                onChange={e => setBtn(i, { label: e.target.value })}
                                className="w-full px-2 py-1.5 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-violet-400"
                              />
                            </div>
                            <div className="flex-1">
                              <label className="text-[9px] text-gray-400 font-semibold block mb-1">Goes to node →</label>
                              <select
                                value={btn.next}
                                onChange={e => setBtn(i, { next: e.target.value })}
                                className="w-full px-2 py-1.5 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-violet-400"
                              >
                                <option value="">— select —</option>
                                {allKeys.map(k => <option key={k} value={k}>{k}</option>)}
                              </select>
                            </div>
                            <button
                              onClick={() => setDraft(d => d ? { ...d, buttons: d.buttons.filter((_, j) => j !== i) } : d)}
                              className="mb-0.5 p-1.5 text-gray-400 hover:text-red-500 shrink-0"
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3.5 h-3.5"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
                            </button>
                          </div>
                          {/* storeAs */}
                          <div className="flex items-center gap-2 flex-wrap">
                            <label className="flex items-center gap-1.5 text-[10px] text-gray-500 cursor-pointer">
                              <input
                                type="checkbox" checked={!!btn.storeAs}
                                onChange={e => setBtn(i, { storeAs: e.target.checked ? { field: '', value: btn.label } : undefined })}
                                className="w-3 h-3 rounded"
                              />
                              Save choice as data field
                            </label>
                            {btn.storeAs && (
                              <>
                                <input
                                  value={btn.storeAs.field}
                                  onChange={e => setBtn(i, { storeAs: { field: e.target.value, value: btn.storeAs?.value ?? '' } })}
                                  placeholder="field (e.g. painPoint)"
                                  className="flex-1 min-w-28 px-2 py-1 border border-gray-200 rounded-lg text-[10px] font-mono focus:outline-none focus:ring-1 focus:ring-violet-400"
                                />
                                <span className="text-[10px] text-gray-400">=</span>
                                <input
                                  value={btn.storeAs.value}
                                  onChange={e => setBtn(i, { storeAs: { field: btn.storeAs?.field ?? '', value: e.target.value } })}
                                  placeholder="value to store"
                                  className="flex-1 min-w-28 px-2 py-1 border border-gray-200 rounded-lg text-[10px] focus:outline-none focus:ring-1 focus:ring-violet-400"
                                />
                              </>
                            )}
                          </div>
                        </div>
                      ))}
                      {draft.buttons.length === 0 && (
                        <p className="text-xs text-gray-400 text-center py-3 bg-gray-50 rounded-xl border-2 border-dashed border-gray-100">No buttons — add one above, or enable free-text below</p>
                      )}
                    </div>
                  </div>

                  {/* ── Free-text handling ── */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-gray-400 block">Free-Text Handling</label>

                    {/* Part A: free-text fallback — for ANY node with buttons */}
                    <div className={`rounded-xl p-4 border transition-colors ${draft.free_text_fallback ? 'bg-indigo-50 border-indigo-200' : 'bg-gray-50 border-gray-100'}`}>
                      <div className="flex items-start gap-2">
                        <input
                          type="checkbox"
                          checked={draft.free_text_fallback != null}
                          onChange={e => setDraft(d => d ? { ...d, free_text_fallback: e.target.checked ? '' : null } : d)}
                          className="w-4 h-4 rounded text-indigo-600 mt-0.5 shrink-0"
                        />
                        <div className="flex-1">
                          <p className={`text-xs font-semibold ${draft.free_text_fallback != null ? 'text-indigo-800' : 'text-gray-600'}`}>
                            User types freely instead of tapping a button
                          </p>
                          <p className="text-[10px] text-gray-400 mt-0.5">
                            When enabled: if a user ignores the buttons and types anything, route them to the selected node (e.g. a &quot;catch-all&quot; or back to the same node with a hint).
                          </p>
                        </div>
                      </div>
                      {draft.free_text_fallback != null && (
                        <div className="mt-3">
                          <label className="text-[9px] text-indigo-700 font-semibold block mb-1">Route their typed message to →</label>
                          <select
                            value={draft.free_text_fallback}
                            onChange={e => setDraft(d => d ? { ...d, free_text_fallback: e.target.value } : d)}
                            className="w-full px-2 py-1.5 border border-indigo-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-400"
                          >
                            <option value="">— select node —</option>
                            {allKeys.map(k => <option key={k} value={k}>{k}</option>)}
                          </select>
                        </div>
                      )}
                    </div>

                    {/* Part B: data collection mode — node has NO buttons, expects typed input */}
                    <div className={`rounded-xl p-4 border transition-colors ${draft.awaits_free_text ? 'bg-violet-50 border-violet-200' : 'bg-gray-50 border-gray-100'}`}>
                      <div className="flex items-start gap-2">
                        <input
                          type="checkbox"
                          checked={draft.awaits_free_text}
                          onChange={e => setDraft(d => d ? { ...d, awaits_free_text: e.target.checked } : d)}
                          className="w-4 h-4 rounded text-violet-600 mt-0.5 shrink-0"
                        />
                        <div className="flex-1">
                          <p className={`text-xs font-semibold ${draft.awaits_free_text ? 'text-violet-800' : 'text-gray-600'}`}>
                            Data collection — this node expects a typed reply
                          </p>
                          <p className="text-[10px] text-gray-400 mt-0.5">
                            No buttons shown. The node waits for the user to type a specific value (e.g. their revenue, OTD rate, meeting time). The text is saved and the flow advances automatically.
                          </p>
                        </div>
                      </div>
                      {draft.awaits_free_text && (
                        <div className="grid grid-cols-3 gap-3 mt-3">
                          <div>
                            <label className="text-[9px] text-violet-700 font-semibold block mb-1">Hint shown to user</label>
                            <input
                              value={draft.free_text_prompt}
                              onChange={e => setDraft(d => d ? { ...d, free_text_prompt: e.target.value } : d)}
                              placeholder="e.g. Type your annual revenue"
                              className="w-full px-2 py-1.5 border border-violet-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-violet-400"
                            />
                          </div>
                          <div>
                            <label className="text-[9px] text-violet-700 font-semibold block mb-1">Save typed value in field</label>
                            <input
                              value={draft.free_text_field}
                              onChange={e => setDraft(d => d ? { ...d, free_text_field: e.target.value } : d)}
                              placeholder="e.g. revenue"
                              className="w-full px-2 py-1.5 border border-violet-200 rounded-lg text-xs font-mono focus:outline-none focus:ring-1 focus:ring-violet-400"
                            />
                          </div>
                          <div>
                            <label className="text-[9px] text-violet-700 font-semibold block mb-1">After saving, go to node →</label>
                            <select
                              value={draft.free_text_next}
                              onChange={e => setDraft(d => d ? { ...d, free_text_next: e.target.value } : d)}
                              className="w-full px-2 py-1.5 border border-violet-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-violet-400"
                            >
                              <option value="">— select node —</option>
                              {allKeys.map(k => <option key={k} value={k}>{k}</option>)}
                            </select>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* No-reply timeout */}
                  <div className={`rounded-xl p-4 border transition-colors ${draft.no_reply_hours != null ? 'bg-amber-50 border-amber-100' : 'bg-gray-50 border-gray-100'}`}>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox" checked={draft.no_reply_hours != null}
                        onChange={e => setDraft(d => d ? { ...d, no_reply_hours: e.target.checked ? 24 : null, no_reply_next: e.target.checked ? (d.no_reply_next ?? '') : null } : d)}
                        className="w-4 h-4 rounded text-amber-600"
                      />
                      <span className={`text-xs font-semibold ${draft.no_reply_hours != null ? 'text-amber-800' : 'text-gray-600'}`}>Auto-advance if no reply</span>
                    </label>
                    {draft.no_reply_hours != null && (
                      <div className="flex gap-4 mt-3 items-end">
                        <div className="w-32">
                          <label className="text-[9px] text-amber-700 font-semibold block mb-1">After (hours)</label>
                          <input
                            type="number" min={1}
                            value={draft.no_reply_hours}
                            onChange={e => setDraft(d => d ? { ...d, no_reply_hours: parseInt(e.target.value) || 24 } : d)}
                            className="w-full px-2 py-1.5 border border-amber-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-amber-400"
                          />
                        </div>
                        <div className="flex-1">
                          <label className="text-[9px] text-amber-700 font-semibold block mb-1">Go to node →</label>
                          <select
                            value={draft.no_reply_next ?? ''}
                            onChange={e => setDraft(d => d ? { ...d, no_reply_next: e.target.value } : d)}
                            className="w-full px-2 py-1.5 border border-amber-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-amber-400"
                          >
                            <option value="">— select node —</option>
                            {allKeys.map(k => <option key={k} value={k}>{k}</option>)}
                          </select>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Terminal + Delay */}
                  <div className="flex gap-6 items-center">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox" checked={draft.is_terminal}
                        onChange={e => setDraft(d => d ? { ...d, is_terminal: e.target.checked } : d)}
                        className="w-4 h-4 rounded"
                      />
                      <span className="text-xs text-gray-600">Terminal node (end of flow)</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <label className="text-xs text-gray-600 whitespace-nowrap">Send delay</label>
                      <input
                        type="number" min={0}
                        value={draft.delay_hours ?? ''}
                        onChange={e => setDraft(d => d ? { ...d, delay_hours: e.target.value ? parseInt(e.target.value) : null } : d)}
                        placeholder="—"
                        className="w-20 px-2 py-1.5 border border-gray-300 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-violet-400"
                      />
                      <span className="text-xs text-gray-400">hours after previous</span>
                    </div>
                  </div>

                  {/* Save / Cancel */}
                  <div className="flex gap-2 pt-2 border-t border-gray-100">
                    <button
                      onClick={saveNode} disabled={saving}
                      className="px-5 py-2 bg-violet-600 text-white rounded-lg text-xs font-semibold hover:bg-violet-700 disabled:opacity-50 transition-colors"
                    >
                      {saving ? 'Saving…' : 'Save Changes'}
                    </button>
                    <button onClick={cancelEdit} className="px-4 py-2 border border-gray-300 text-gray-600 rounded-lg text-xs font-medium hover:bg-gray-50 transition-colors">
                      Cancel
                    </button>
                  </div>
                </div>

              ) : (
                /* ── VIEW MODE ── */
                <>
                  <div className="px-4 pt-3 pb-2">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-1.5">Message</p>
                    <div className="bg-green-50 border border-green-100 rounded-xl px-3 py-2.5">
                      <p className={`text-xs text-gray-700 whitespace-pre-wrap leading-relaxed ${!isExp ? 'line-clamp-4' : ''}`}>
                        {node.message}
                      </p>
                      {node.message.length > 220 && (
                        <button onClick={() => toggleExpand(node.node_key)} className="text-[10px] text-green-700 font-semibold mt-1.5 hover:text-green-900">
                          {isExp ? '▲ Collapse' : '▼ Show full message'}
                        </button>
                      )}
                    </div>
                  </div>

                  {(node.buttons.length > 0 || node.awaits_free_text || node.free_text_fallback || node.no_reply_hours) ? (
                    <div className="px-4 pb-4 pt-1">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-2">Conditions &amp; Next Steps</p>
                      <div className="space-y-1.5">
                        {node.buttons.map((btn, i) => {
                          const nxt = nodes.find(n => n.node_key === btn.next);
                          const nc = nxt ? safeC(nxt.stage) : null;
                          return (
                            <div key={i} className="flex items-center gap-2 flex-wrap">
                              <div className="flex items-center gap-1.5 bg-gray-50 border border-gray-100 rounded-lg px-2.5 py-1.5 min-w-[170px]">
                                <span className="text-[10px] font-bold text-gray-400">REPLY</span>
                                <span className="text-xs text-gray-700">{btn.label}</span>
                              </div>
                              <span className="text-gray-300 text-sm select-none">──→</span>
                              <button onClick={() => jumpTo(btn.next)} className={`text-xs px-2.5 py-1.5 rounded-lg font-medium hover:opacity-75 transition-opacity ${nc ? nc.badge : 'bg-gray-100 text-gray-600'}`}>
                                {nxt?.name ?? (btn.next || '(none)')}
                              </button>
                              {btn.storeAs && (
                                <span className="text-[9px] text-gray-400 font-mono bg-gray-50 px-1.5 py-0.5 rounded">
                                  saves {btn.storeAs.field} = &quot;{btn.storeAs.value}&quot;
                                </span>
                              )}
                            </div>
                          );
                        })}

                        {/* Free-text fallback (user types instead of tapping button) */}
                        {node.free_text_fallback && (() => {
                          const nxt = nodes.find(n => n.node_key === node.free_text_fallback);
                          const nc = nxt ? safeC(nxt.stage) : null;
                          return (
                            <div className="flex items-center gap-2 flex-wrap">
                              <div className="flex items-center gap-1.5 bg-indigo-50 border border-indigo-100 rounded-lg px-2.5 py-1.5 min-w-[170px]">
                                <span className="text-[10px] font-bold text-indigo-400">TYPED FREELY</span>
                                <span className="text-xs text-indigo-700">ignores buttons</span>
                              </div>
                              <span className="text-gray-300 text-sm select-none">──→</span>
                              <button onClick={() => jumpTo(node.free_text_fallback!)} className={`text-xs px-2.5 py-1.5 rounded-lg font-medium hover:opacity-75 ${nc ? nc.badge : 'bg-gray-100 text-gray-600'}`}>
                                {nxt?.name ?? node.free_text_fallback}
                              </button>
                            </div>
                          );
                        })()}

                        {/* Data collection (node expects typed input, no buttons) */}
                        {node.awaits_free_text && (
                          <div className="flex items-center gap-2 flex-wrap">
                            <div className="flex items-center gap-1.5 bg-violet-50 border border-violet-100 rounded-lg px-2.5 py-1.5 min-w-[170px]">
                              <span className="text-[10px] font-bold text-violet-500">COLLECT DATA</span>
                              <span className="text-xs text-violet-700">{node.free_text_prompt || 'Awaits typed input'}</span>
                            </div>
                            <span className="text-gray-300 text-sm select-none">──→</span>
                            {node.free_text_next && (() => {
                              const nxt = nodes.find(n => n.node_key === node.free_text_next);
                              const nc = nxt ? safeC(nxt.stage) : null;
                              return (
                                <button onClick={() => jumpTo(node.free_text_next)} className={`text-xs px-2.5 py-1.5 rounded-lg font-medium hover:opacity-75 ${nc ? nc.badge : 'bg-gray-100 text-gray-600'}`}>
                                  {nxt?.name ?? node.free_text_next}
                                </button>
                              );
                            })()}
                            {node.free_text_field && <span className="text-[9px] text-gray-400 font-mono bg-gray-50 px-1.5 py-0.5 rounded">saves {node.free_text_field}</span>}
                          </div>
                        )}

                        {node.no_reply_hours != null && node.no_reply_next && (() => {
                          const nxt = nodes.find(n => n.node_key === node.no_reply_next);
                          const nc = nxt ? safeC(nxt.stage) : null;
                          return (
                            <div className="flex items-center gap-2 flex-wrap">
                              <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-100 rounded-lg px-2.5 py-1.5 min-w-[170px]">
                                <span className="text-[10px] font-bold text-amber-500">NO REPLY</span>
                                <span className="text-xs text-amber-700">after {node.no_reply_hours}h</span>
                              </div>
                              <span className="text-gray-300 text-sm select-none">──→</span>
                              <button onClick={() => jumpTo(node.no_reply_next!)} className={`text-xs px-2.5 py-1.5 rounded-lg font-medium hover:opacity-75 ${nc ? nc.badge : 'bg-gray-100 text-gray-600'}`}>
                                {nxt?.name ?? node.no_reply_next}
                              </button>
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  ) : (
                    <div className="px-4 pb-4 pt-1">
                      <p className="text-[10px] text-gray-400 italic">No conditions — message sent automatically</p>
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
