'use client';
import { useState, useEffect } from 'react';
import { EMAIL_TEMPLATES, TEMPLATE_CATEGORIES, TemplateCategory } from '@/lib/templates';

interface AnyTemplate {
  id: string;
  name: string;
  category: TemplateCategory;
  description: string;
  subject: string;
  body: string;
  isCustom?: boolean;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (subject: string, body: string) => void;
  leadName: string;
  leadCompany: string;
  leadProblem: string;
}

function fill(text: string, name: string, company: string, problem: string) {
  return text
    .replace(/\{\{name\}\}/g, name)
    .replace(/\{\{company\}\}/g, company)
    .replace(/\{\{problem\}\}/g, problem);
}

export default function TemplateSelectorModal({ isOpen, onClose, onSelect, leadName, leadCompany, leadProblem }: Props) {
  const [activeCategory, setActiveCategory] = useState<TemplateCategory | 'all'>('all');
  const [preview, setPreview] = useState<AnyTemplate | null>(null);
  const [customTemplates, setCustomTemplates] = useState<AnyTemplate[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    fetch('/api/templates')
      .then(r => r.json())
      .then((rows: { id: number; name: string; category: string; description: string; subject: string; body: string }[]) => {
        if (!Array.isArray(rows)) return;
        setCustomTemplates(rows.map(r => ({
          id: `custom-${r.id}`,
          name: r.name,
          category: r.category as TemplateCategory,
          description: r.description,
          subject: r.subject,
          body: r.body,
          isCustom: true,
        })));
      })
      .catch(() => {});
  }, [isOpen]);

  // all hooks must be above this early return
  if (!isOpen) return null;

  const allTemplates: AnyTemplate[] = [
    ...customTemplates,
    ...EMAIL_TEMPLATES.map(t => ({ ...t, isCustom: false })),
  ];

  const filtered = activeCategory === 'all'
    ? allTemplates
    : allTemplates.filter(t => t.category === activeCategory);

  function apply(template: AnyTemplate) {
    onSelect(
      fill(template.subject, leadName, leadCompany, leadProblem),
      fill(template.body, leadName, leadCompany, leadProblem)
    );
    onClose();
  }

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[60] p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[85vh] flex flex-col">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
          <div>
            <h2 className="text-base font-semibold text-gray-900">Select a Template</h2>
            <p className="text-xs text-gray-500 mt-0.5">Placeholders fill automatically with {leadName}&apos;s details</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-5 h-5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Category pills */}
        <div className="flex gap-2 px-6 py-3 border-b border-gray-100 flex-wrap shrink-0">
          <button
            onClick={() => setActiveCategory('all')}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${activeCategory === 'all' ? 'bg-violet-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
          >
            All ({allTemplates.length})
          </button>
          {(Object.entries(TEMPLATE_CATEGORIES) as [TemplateCategory, string][]).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setActiveCategory(key)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${activeCategory === key ? 'bg-violet-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* List + preview */}
        <div className="flex flex-1 overflow-hidden">

          {/* Template list */}
          <div className={`overflow-y-auto p-4 space-y-2 ${preview ? 'w-1/2 border-r border-gray-100' : 'w-full'}`}>
            {filtered.map(template => (
              <div
                key={template.id}
                onClick={() => setPreview(template)}
                className={`cursor-pointer rounded-xl border p-4 transition-all ${preview?.id === template.id ? 'border-violet-300 bg-violet-50' : 'border-gray-100 bg-white hover:border-gray-200 hover:shadow-sm'}`}
              >
                <div className="flex items-start justify-between gap-2 mb-1">
                  <p className="text-sm font-medium text-gray-900">{template.name}</p>
                  <div className="flex items-center gap-1 shrink-0">
                    {template.isCustom && (
                      <span className="text-xs bg-violet-100 text-violet-700 px-2 py-0.5 rounded-full font-medium">Custom</span>
                    )}
                    <span className="text-xs bg-violet-50 text-violet-600 px-2 py-0.5 rounded-full">{TEMPLATE_CATEGORIES[template.category]}</span>
                  </div>
                </div>
                <p className="text-xs text-gray-500 mb-2">{template.description}</p>
                <div className="bg-gray-50 rounded-lg px-2.5 py-1.5">
                  <p className="text-xs text-gray-700 font-medium truncate">{template.subject}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Preview pane */}
          {preview && (
            <div className="w-1/2 flex flex-col overflow-hidden">
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Preview — filled with lead details</p>
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Subject</p>
                  <p className="text-sm font-medium text-gray-900 bg-gray-50 rounded-lg px-3 py-2.5">
                    {fill(preview.subject, leadName, leadCompany, leadProblem)}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Body</p>
                  <pre className="text-xs text-gray-700 bg-gray-50 rounded-lg px-3 py-2.5 whitespace-pre-wrap font-mono leading-relaxed">
                    {fill(preview.body, leadName, leadCompany, leadProblem)}
                  </pre>
                </div>
              </div>
              <div className="px-4 py-3 border-t border-gray-100 shrink-0">
                <button
                  onClick={() => apply(preview)}
                  className="w-full px-4 py-2 bg-violet-600 text-white rounded-lg text-sm font-medium hover:bg-violet-700 transition-colors"
                >
                  Use This Template
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
