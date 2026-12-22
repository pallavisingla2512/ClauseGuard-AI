import React, { useState, useEffect } from 'react';
import { Clock, CheckCircle2, AlertTriangle, Calendar, Plus } from 'lucide-react';

export default function DeadlineWatchdogPage() {
  const [deadlines, setDeadlines] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/deadlines')
      .then(res => res.json())
      .then(data => {
        setDeadlines(data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  const markComplete = async (id: string) => {
    await fetch(`/api/deadlines/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'completed' })
    });
    setDeadlines(deadlines.map(d => d.id === id ? { ...d, status: 'completed' } : d));
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="bg-gradient-to-r from-[#101F35] to-[#1c3558] rounded-2xl p-6 text-white shadow-xl flex items-center justify-between">
        <div>
          <span className="px-2.5 py-0.5 bg-[#087F70] text-white rounded-full text-xs font-semibold uppercase">
            Persistent Watchdog
          </span>
          <h1 className="text-2xl font-bold mt-1">Deadline Watchdog & Reminders</h1>
          <p className="text-sm text-slate-300 mt-1">
            Never miss insurance free-look windows, lease renewal notices, probation end dates, or subscription auto-renewals.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900">Active Contract Deadlines</h2>

        <div className="divide-y divide-slate-100">
          {deadlines.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-sm">No active deadlines found.</div>
          ) : (
            deadlines.map((dl: any) => (
              <div key={dl.id} className="py-4 flex items-center justify-between hover:bg-slate-50 px-4 rounded-xl transition">
                <div className="flex items-start gap-3">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    dl.status === 'completed' ? 'bg-emerald-50 text-[#087F70]' : 'bg-amber-50 text-amber-600'
                  }`}>
                    {dl.status === 'completed' ? <CheckCircle2 className="w-5 h-5" /> : <Clock className="w-5 h-5" />}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">{dl.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{dl.document_title}</p>
                    <p className="text-xs text-slate-600 font-mono mt-1">Source: {dl.source_clause}</p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <span className="px-3 py-1 bg-amber-50 text-amber-800 rounded-full text-xs font-bold">
                      Due: {dl.due_date}
                    </span>
                  </div>
                  {dl.status !== 'completed' && (
                    <button
                      onClick={() => markComplete(dl.id)}
                      className="px-3 py-1.5 bg-[#087F70] text-white rounded-xl text-xs font-semibold hover:bg-[#076b5e] transition"
                    >
                      Mark Complete
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
