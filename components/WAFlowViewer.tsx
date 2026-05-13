'use client';
import { useState } from 'react';
import { FLOW_NODES, STAGE_LABELS, FlowData } from '@/lib/wa-flow';

const STAGE_COLORS: Record<number, { bg: string; badge: string; border: string }> = {
  1: { bg: 'bg-blue-50',   badge: 'bg-blue-100 text-blue-700',   border: 'border-blue-200' },
  2: { bg: 'bg-orange-50', badge: 'bg-orange-100 text-orange-700', border: 'border-orange-200' },
  3: { bg: 'bg-purple-50', badge: 'bg-purple-100 text-purple-700', border: 'border-purple-200' },
  4: { bg: 'bg-yellow-50', badge: 'bg-yellow-100 text-yellow-700', border: 'border-yellow-200' },
  5: { bg: 'bg-pink-50',   badge: 'bg-pink-100 text-pink-700',   border: 'border-pink-200' },
  6: { bg: 'bg-green-50',  badge: 'bg-green-100 text-green-700',  border: 'border-green-200' },
  7: { bg: 'bg-gray-50',   badge: 'bg-gray-100 text-gray-600',   border: 'border-gray-200' },
};

const NODE_ORDER = [
  'welcome',
  'lot_tax', 'pain_followup',
  'how_works',
  'results', 'story_followup',
  'capital_report_intro', 'capital_report_q2', 'capital_report_q3', 'capital_report_result',
  'assessment',
  'industry_qual', 'industry_specific',
  'booking_confirmation', 'assessment_confirmed', 'pre_call_complete',
  'day_before_reminder', 'post_assessment', 'internal_discussion',
  'pilot_invitation', 'pilot_confirmed',
  'long_term_nurture', 'nurture_t1',
  'unsubscribe', 'removed',
];

const PREVIEW: FlowData = {
  leadName: 'Rajesh Kumar',
  firstName: 'Rajesh',
  companyName: 'Acme Packaging',
  industry: 'Flexible Packaging',
  painPoint: 'Working Capital Drag',
  revenue: '₹50 Cr',
  wipValue: '₹12 Cr',
  otdRate: '78%',
  assessmentDate: 'Thursday 3pm',
  expertName: 'PatternLab Expert',
  machineCount: '12 machines',
  nurtureFreq: '2-3x/month',
};

interface Props {
  onDuplicated?: (newId: number) => void;
}

export default function WAFlowViewer({ onDuplicated }: Props) {
  const [selectedStage, setSelectedStage] = useState<number | 'all'>('all');
  const [duplicating, setDuplicating] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [flash, setFlash] = useState<string | null>(null);

  const nodes = NODE_ORDER
    .map(id => FLOW_NODES[id])
    .filter(Boolean)
    .filter(n => selectedStage === 'all' || n.stage === selectedStage);

  const toggleExpand = (id: string) => {
    const next = new Set(expanded);
    next.has(id) ? next.delete(id) : next.add(id);
    setExpanded(next);
  };

  const jumpTo = (id: string) => {
    setSelectedStage('all');
    setTimeout(() => {
      document.getElementById(`flow-node-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setFlash(id);
      setTimeout(() => setFlash(null), 1800);
    }, 50);
  };

  const totalNodes = NODE_ORDER.length;

  const handleDuplicate = async () => {
    const name = prompt('Name for the editable copy:', 'WhatsApp Flow');
    if (!name?.trim()) return;
    setDuplicating(true);
    const res = await fetch('/api/flow-templates', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: name.trim(), duplicateFromSystem: true }),
    });
    if (res.ok) {
      const { id } = await res.json();
      onDuplicated?.(id);
    }
    setDuplicating(false);
  };

  return (
    <div className="flex flex-col h-full overflow-hidden bg-gray-50">
      {/* Header */}
      <div className="flex items-center gap-4 px-6 py-4 border-b border-gray-100 bg-white shrink-0">
        <div className="flex-1">
          <h2 className="text-sm font-semibold text-gray-900">WhatsApp Automation Flow</h2>
          <p className="text-xs text-gray-400 mt-0.5">7 stages · {totalNodes} nodes · PatternLab lead journey · read-only example</p>
        </div>
        <button
          onClick={handleDuplicate}
          disabled={duplicating}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-medium hover:bg-green-700 disabled:opacity-60 transition-colors shrink-0"
          title="Create an editable copy of this flow"
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3.5 h-3.5">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 01-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 011.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 00-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 01-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 00-3.375-3.375h-1.5a1.125 1.125 0 01-1.125-1.125v-1.5a3.375 3.375 0 00-3.375-3.375H9.75" />
          </svg>
          {duplicating ? 'Duplicating…' : 'Duplicate & Edit'}
        </button>
        <div className="flex gap-3 text-center shrink-0">
          {[1,2,3,4,5,6,7].map(s => {
            const count = NODE_ORDER.filter(id => FLOW_NODES[id]?.stage === s).length;
            const c = STAGE_COLORS[s];
            return (
              <div key={s} className={`px-2 py-1 rounded-lg ${c.bg}`}>
                <p className={`text-[10px] font-bold ${c.badge.split(' ')[1]}`}>S{s}</p>
                <p className="text-[9px] text-gray-500">{count} nodes</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Stage filter */}
      <div className="flex items-center gap-1.5 px-6 py-3 border-b border-gray-100 bg-white overflow-x-auto shrink-0">
        <button
          onClick={() => setSelectedStage('all')}
          className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${selectedStage === 'all' ? 'bg-gray-800 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
        >
          All Nodes
        </button>
        {[1,2,3,4,5,6,7].map(s => {
          const c = STAGE_COLORS[s];
          const active = selectedStage === s;
          return (
            <button
              key={s}
              onClick={() => setSelectedStage(s)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${active ? c.badge + ' ring-1 ring-inset ring-current' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
            >
              S{s} · {STAGE_LABELS[s]}
            </button>
          );
        })}
      </div>

      {/* Node cards */}
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
        {nodes.map(node => {
          const c = STAGE_COLORS[node.stage];
          const isExpanded = expanded.has(node.id);
          const isFlashing = flash === node.id;
          let msg = '';
          try { msg = node.getMessage(PREVIEW); } catch { msg = '—'; }

          return (
            <div
              key={node.id}
              id={`flow-node-${node.id}`}
              className={`bg-white rounded-2xl border shadow-sm transition-all duration-300 ${isFlashing ? 'border-violet-400 shadow-violet-100 shadow-lg' : 'border-gray-100'}`}
            >
              {/* Node header */}
              <div className={`flex items-center gap-2.5 px-4 py-3 rounded-t-2xl ${c.bg} border-b ${c.border}`}>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${c.badge}`}>
                  S{node.stage} · {STAGE_LABELS[node.stage]}
                </span>
                <span className="text-xs font-semibold text-gray-800 flex-1 truncate">{node.name}</span>
                <code className="text-[9px] text-gray-400 font-mono bg-white/70 px-1.5 py-0.5 rounded shrink-0">{node.id}</code>
                {node.isTerminal && (
                  <span className="text-[9px] px-1.5 py-0.5 bg-red-100 text-red-600 rounded-full font-bold shrink-0">TERMINAL</span>
                )}
                {node.delayHours && (
                  <span className="text-[9px] px-1.5 py-0.5 bg-amber-100 text-amber-700 rounded-full font-medium shrink-0">
                    ⏱ delay {node.delayHours / 24}d
                  </span>
                )}
              </div>

              {/* Message preview */}
              <div className="px-4 pt-3 pb-2">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-gray-400 mb-1.5">Message sent to lead</p>
                <div className="bg-green-50 border border-green-100 rounded-xl px-3 py-2.5">
                  <p className={`text-xs text-gray-700 whitespace-pre-wrap leading-relaxed ${!isExpanded ? 'line-clamp-4' : ''}`}>
                    {msg}
                  </p>
                  {msg.length > 220 && (
                    <button
                      onClick={() => toggleExpand(node.id)}
                      className="text-[10px] text-green-700 font-semibold mt-1.5 hover:text-green-900"
                    >
                      {isExpanded ? '▲ Collapse message' : '▼ Show full message'}
                    </button>
                  )}
                </div>
              </div>

              {/* Conditions / transitions */}
              {(node.buttons?.length || node.awaitsFreeText || node.noReplyAfterHours) ? (
                <div className="px-4 pb-4 pt-1">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-gray-400 mb-2 mt-1">Conditions &amp; Next Steps</p>
                  <div className="space-y-1.5">

                    {/* Button replies */}
                    {node.buttons?.map(btn => {
                      const nextNode = FLOW_NODES[btn.next];
                      const nc = nextNode ? STAGE_COLORS[nextNode.stage] : null;
                      return (
                        <div key={btn.value} className="flex items-center gap-2 flex-wrap">
                          <div className="flex items-center gap-1.5 bg-gray-50 border border-gray-100 rounded-lg px-2.5 py-1.5 min-w-[180px]">
                            <span className="text-[10px] font-bold text-gray-400">REPLY</span>
                            <span className="text-xs text-gray-700">{btn.label}</span>
                          </div>
                          <span className="text-gray-300 text-sm font-light select-none">──→</span>
                          <button
                            onClick={() => jumpTo(btn.next)}
                            className={`text-xs px-2.5 py-1.5 rounded-lg font-medium hover:opacity-75 transition-opacity ${nc ? nc.badge : 'bg-gray-100 text-gray-600'}`}
                            title={`Jump to: ${btn.next}`}
                          >
                            {nextNode?.name ?? btn.next}
                          </button>
                          {btn.storeAs && (
                            <span className="text-[9px] text-gray-400 font-mono bg-gray-50 px-1.5 py-0.5 rounded">
                              saves {btn.storeAs.field} = &quot;{btn.storeAs.value}&quot;
                            </span>
                          )}
                        </div>
                      );
                    })}

                    {/* Free text input */}
                    {node.awaitsFreeText && (
                      <div className="flex items-center gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 bg-indigo-50 border border-indigo-100 rounded-lg px-2.5 py-1.5 min-w-[180px]">
                          <span className="text-[10px] font-bold text-indigo-400">FREE TEXT</span>
                          <span className="text-xs text-indigo-700">{node.freeTextPrompt || 'Open reply'}</span>
                        </div>
                        <span className="text-gray-300 text-sm font-light select-none">──→</span>
                        {node.freeTextNext && (() => {
                          const nextNode = FLOW_NODES[node.freeTextNext];
                          const nc = nextNode ? STAGE_COLORS[nextNode.stage] : null;
                          return (
                            <button
                              onClick={() => jumpTo(node.freeTextNext!)}
                              className={`text-xs px-2.5 py-1.5 rounded-lg font-medium hover:opacity-75 transition-opacity ${nc ? nc.badge : 'bg-gray-100 text-gray-600'}`}
                            >
                              {nextNode?.name ?? node.freeTextNext}
                            </button>
                          );
                        })()}
                        {node.freeTextField && (
                          <span className="text-[9px] text-gray-400 font-mono bg-gray-50 px-1.5 py-0.5 rounded">
                            saves {node.freeTextField}
                          </span>
                        )}
                      </div>
                    )}

                    {/* No-reply timeout */}
                    {node.noReplyAfterHours && node.noReplyNext && (() => {
                      const nextNode = FLOW_NODES[node.noReplyNext];
                      const nc = nextNode ? STAGE_COLORS[nextNode.stage] : null;
                      return (
                        <div className="flex items-center gap-2 flex-wrap">
                          <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-100 rounded-lg px-2.5 py-1.5 min-w-[180px]">
                            <span className="text-[10px] font-bold text-amber-500">NO REPLY</span>
                            <span className="text-xs text-amber-700">after {node.noReplyAfterHours}h</span>
                          </div>
                          <span className="text-gray-300 text-sm font-light select-none">──→</span>
                          <button
                            onClick={() => jumpTo(node.noReplyNext!)}
                            className={`text-xs px-2.5 py-1.5 rounded-lg font-medium hover:opacity-75 transition-opacity ${nc ? nc.badge : 'bg-gray-100 text-gray-600'}`}
                          >
                            {nextNode?.name ?? node.noReplyNext}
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
            </div>
          );
        })}
      </div>
    </div>
  );
}
