'use client';
import { useState, useEffect, useMemo, FormEvent } from 'react';
import Link from 'next/link';

interface Task {
  id: number;
  title: string;
  description: string;
  due_date: string | null;
  due_time: string | null;
  completed: number;
  color: string;
}

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAYS   = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];

const C: Record<string, { dot: string; ring: string }> = {
  violet: { dot: 'bg-violet-500', ring: 'ring-violet-400' },
  blue:   { dot: 'bg-blue-500',   ring: 'ring-blue-400'   },
  green:  { dot: 'bg-green-500',  ring: 'ring-green-400'  },
  amber:  { dot: 'bg-amber-500',  ring: 'ring-amber-400'  },
  red:    { dot: 'bg-red-500',    ring: 'ring-red-400'    },
  pink:   { dot: 'bg-pink-500',   ring: 'ring-pink-400'   },
};

function fmt(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

function displayDate(s: string) {
  const [y,m,d] = s.split('-').map(Number);
  return new Date(y, m-1, d).toLocaleDateString('en-US', { weekday:'long', month:'long', day:'numeric' });
}

function grid(year: number, month: number): Date[] {
  const first = new Date(year, month, 1);
  const last  = new Date(year, month+1, 0);
  const dow   = (first.getDay() + 6) % 7;
  const cells: Date[] = [];
  for (let i = dow; i > 0; i--) cells.push(new Date(year, month, 1-i));
  for (let d = 1; d <= last.getDate(); d++) cells.push(new Date(year, month, d));
  let n = 1;
  while (cells.length < 42) cells.push(new Date(year, month+1, n++));
  return cells;
}

export default function CalendarPage() {
  const today    = new Date();
  const todayStr = fmt(today);

  const [year,     setYear]     = useState(today.getFullYear());
  const [month,    setMonth]    = useState(today.getMonth());
  const [sel,      setSel]      = useState(todayStr);
  const [tasks,    setTasks]    = useState<Task[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [fTitle,   setFTitle]   = useState('');
  const [fTime,    setFTime]    = useState('');
  const [fColor,   setFColor]   = useState('violet');
  const [saving,   setSaving]   = useState(false);

  useEffect(() => {
    fetch('/api/tasks').then(r => r.json()).then(d => setTasks(Array.isArray(d) ? d : [])).catch(() => {});
  }, []);

  const cells = useMemo(() => grid(year, month), [year, month]);

  const byDate = useMemo(() => {
    const m: Record<string, Task[]> = {};
    for (const t of tasks) {
      if (t.due_date) { m[t.due_date] ??= []; m[t.due_date].push(t); }
    }
    return m;
  }, [tasks]);

  const selTasks   = byDate[sel] ?? [];
  const remaining  = selTasks.filter(t => !t.completed).length;

  const prevMonth = () => month === 0 ? (setMonth(11), setYear(y => y-1)) : setMonth(m => m-1);
  const nextMonth = () => month === 11 ? (setMonth(0), setYear(y => y+1)) : setMonth(m => m+1);

  const toggle = async (t: Task) => {
    const v = t.completed ? 0 : 1;
    setTasks(p => p.map(x => x.id === t.id ? { ...x, completed: v } : x));
    await fetch(`/api/tasks/${t.id}`, { method:'PATCH', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ completed: v }) });
  };

  const del = async (id: number) => {
    setTasks(p => p.filter(t => t.id !== id));
    await fetch(`/api/tasks/${id}`, { method:'DELETE' });
  };

  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (!fTitle.trim() || saving) return;
    setSaving(true);
    try {
      const res  = await fetch('/api/tasks', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ title: fTitle.trim(), due_date: sel, due_time: fTime || null, color: fColor }) });
      const task = await res.json();
      setTasks(p => [...p, task]);
      setFTitle(''); setFTime(''); setFColor('violet'); setShowForm(false);
    } finally { setSaving(false); }
  };

  const openForm = () => { setFTitle(''); setFTime(''); setFColor('violet'); setShowForm(true); };

  return (
    <div className="p-6 lg:p-8">
      {/* Page header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Calendar</h1>
          <p className="text-gray-500 text-sm mt-0.5">Schedule and track your tasks</p>
        </div>
        <Link href="/" className="text-sm text-violet-600 font-medium hover:underline">← Dashboard</Link>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 items-start">

        {/* ── Calendar grid ── */}
        <div className="flex-1 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">

          {/* Month nav */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <button onClick={prevMonth} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4 text-gray-600"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5"/></svg>
            </button>
            <h2 className="font-semibold text-gray-900 text-sm">{MONTHS[month]} {year}</h2>
            <button onClick={nextMonth} className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-4 h-4 text-gray-600"><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5"/></svg>
            </button>
          </div>

          {/* Day-of-week headers */}
          <div className="grid grid-cols-7 border-b border-gray-100">
            {DAYS.map(d => (
              <div key={d} className="text-center text-xs font-semibold text-gray-400 py-2.5">{d}</div>
            ))}
          </div>

          {/* Day cells */}
          <div className="grid grid-cols-7">
            {cells.map((date, i) => {
              const ds          = fmt(date);
              const isCurrent   = date.getMonth() === month;
              const isToday     = ds === todayStr;
              const isSel       = ds === sel;
              const dayTasks    = byDate[ds] ?? [];
              const dayLeft     = dayTasks.filter(t => !t.completed).length;

              return (
                <button key={i} onClick={() => setSel(ds)}
                  className={`min-h-[76px] p-2 text-left border-b border-r border-gray-50 transition-colors ${isSel ? 'bg-violet-50' : 'hover:bg-gray-50'} ${i % 7 === 6 ? 'border-r-0' : ''}`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className={`text-sm font-medium w-6 h-6 flex items-center justify-center rounded-full transition-colors ${
                      isToday  ? 'bg-violet-600 text-white' :
                      isSel    ? 'bg-violet-100 text-violet-700' :
                      isCurrent ? 'text-gray-900' : 'text-gray-300'
                    }`}>{date.getDate()}</span>
                    {dayTasks.length > 0 && (
                      <span className={`text-[10px] font-bold px-1 py-0.5 rounded-full leading-none ${
                        dayLeft === 0 ? 'bg-green-100 text-green-600' : 'bg-violet-100 text-violet-600'
                      }`}>{dayLeft > 0 ? dayLeft : '✓'}</span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-0.5">
                    {dayTasks.slice(0,4).map(t => (
                      <div key={t.id} className={`w-1.5 h-1.5 rounded-full ${C[t.color]?.dot ?? 'bg-violet-500'} ${t.completed ? 'opacity-30' : ''}`}/>
                    ))}
                    {dayTasks.length > 4 && <span className="text-[9px] text-gray-400">+{dayTasks.length-4}</span>}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* ── Task panel ── */}
        <div className="w-full lg:w-80 shrink-0 bg-white rounded-2xl border border-gray-100 shadow-sm">

          {/* Panel header */}
          <div className="px-5 py-4 border-b border-gray-100">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-gray-900">{displayDate(sel)}</p>
                {selTasks.length > 0 && (
                  <p className="text-xs text-gray-400 mt-0.5">
                    {remaining === 0 ? '🎉 All done!' : `${remaining} remaining`}
                    {selTasks.filter(t => t.completed).length > 0 && ` · ${selTasks.filter(t => t.completed).length} done`}
                  </p>
                )}
              </div>
              <button onClick={openForm} className="flex items-center gap-1 bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-3 h-3"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15"/></svg>
                Add
              </button>
            </div>
          </div>

          {/* Add form */}
          {showForm && (
            <form onSubmit={add} className="px-5 py-4 border-b border-gray-100 bg-violet-50">
              <input autoFocus value={fTitle} onChange={e => setFTitle(e.target.value)} placeholder="Task title…"
                className="w-full text-sm border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-violet-300 bg-white mb-2"/>
              <div className="flex items-center gap-2 mb-3">
                <input type="time" value={fTime} onChange={e => setFTime(e.target.value)}
                  className="flex-1 text-sm border border-gray-200 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-violet-300 bg-white"/>
                <div className="flex gap-1.5">
                  {Object.keys(C).map(c => (
                    <button key={c} type="button" onClick={() => setFColor(c)}
                      className={`w-5 h-5 rounded-full ${C[c].dot} transition-all ${fColor === c ? `ring-2 ring-offset-1 ${C[c].ring} scale-110` : 'hover:scale-105'}`}/>
                  ))}
                </div>
              </div>
              <div className="flex gap-2">
                <button type="submit" disabled={saving || !fTitle.trim()}
                  className="flex-1 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white text-sm font-semibold py-1.5 rounded-lg transition-colors">
                  {saving ? 'Saving…' : 'Save'}
                </button>
                <button type="button" onClick={() => setShowForm(false)}
                  className="px-3 text-sm text-gray-500 hover:text-gray-700 rounded-lg hover:bg-gray-100 transition-colors">Cancel</button>
              </div>
            </form>
          )}

          {/* Task list */}
          <div className="max-h-[520px] overflow-y-auto">
            {selTasks.length === 0 && !showForm ? (
              <div className="px-5 py-10 text-center">
                <p className="text-gray-400 text-sm">No tasks for this day.</p>
                <button onClick={openForm} className="text-violet-600 text-sm font-medium mt-1 hover:underline">Add a task</button>
              </div>
            ) : (
              <>
                {/* Pending */}
                {selTasks.filter(t => !t.completed).map(t => (
                  <div key={t.id} className="flex items-start gap-3 px-5 py-3.5 border-b border-gray-50 group hover:bg-gray-50 transition-colors">
                    <button onClick={() => toggle(t)}
                      className="mt-0.5 w-4 h-4 rounded-full border-2 border-gray-300 hover:border-violet-500 flex items-center justify-center shrink-0 transition-colors"/>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 leading-snug">{t.title}</p>
                      {t.due_time && <p className="text-xs text-gray-400 mt-0.5">{t.due_time}</p>}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className={`w-2 h-2 rounded-full ${C[t.color]?.dot ?? 'bg-violet-500'}`}/>
                      <button onClick={() => del(t.id)} className="opacity-0 group-hover:opacity-100 transition-opacity text-gray-300 hover:text-red-400">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3.5 h-3.5"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
                      </button>
                    </div>
                  </div>
                ))}

                {/* Completed section */}
                {selTasks.filter(t => t.completed).length > 0 && (
                  <>
                    <div className="px-5 py-2 bg-gray-50 border-b border-gray-100">
                      <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Completed</p>
                    </div>
                    {selTasks.filter(t => t.completed).map(t => (
                      <div key={t.id} className="flex items-start gap-3 px-5 py-3 border-b border-gray-50 group">
                        <button onClick={() => toggle(t)}
                          className="mt-0.5 w-4 h-4 rounded-full border-2 border-green-400 bg-green-400 flex items-center justify-center shrink-0">
                          <svg viewBox="0 0 12 12" className="w-2.5 h-2.5 fill-none stroke-white stroke-2"><path d="M2 6l3 3 5-5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                        </button>
                        <div className="flex-1 min-w-0 opacity-50">
                          <p className="text-sm text-gray-500 line-through leading-snug">{t.title}</p>
                          {t.due_time && <p className="text-xs text-gray-400 mt-0.5">{t.due_time}</p>}
                        </div>
                        <button onClick={() => del(t.id)} className="opacity-0 group-hover:opacity-100 transition-opacity text-gray-300 hover:text-red-400 shrink-0">
                          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-3.5 h-3.5"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>
                        </button>
                      </div>
                    ))}
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
