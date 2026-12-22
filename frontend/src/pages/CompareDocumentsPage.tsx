import React, { useState, useEffect } from 'react';
import { GitCompare, CheckCircle2, Sparkles, Trophy, ThumbsUp, ThumbsDown } from 'lucide-react';

export default function CompareDocumentsPage() {
  const [documents, setDocuments] = useState<any[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [userGoal, setUserGoal] = useState('');
  const [comparisonResult, setComparisonResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    fetch('/api/documents')
      .then(res => res.json())
      .then(data => {
        setDocuments(data);
        if (data.length >= 2) {
          setSelectedIds([data[0].id, data[1].id]);
        }
      })
      .catch(err => console.error(err));
  }, []);

  const handleCompare = async () => {
    if (selectedIds.length < 2) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/documents/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          document_ids: selectedIds,
          user_goal: userGoal.trim()
        })
      });
      const data = await res.json();
      if (data.error) {
        setErrorMsg(data.error);
      } else {
        setComparisonResult(data);
      }
    } catch (err) {
      console.error(err);
      setErrorMsg('Failed to compare documents. Please check backend connection.');
    } finally {
      setLoading(false);
    }
  };

  const quickGoals = [
    'Best camera, battery & value for money',
    'Most flexible leave & employee benefits',
    'Lowest hospital out-of-pocket cost'
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="bg-gradient-to-r from-[#101F35] to-[#1c3558] rounded-2xl p-6 text-white shadow-xl flex items-center justify-between">
        <div>
          <span className="px-2.5 py-0.5 bg-[#087F70] text-white rounded-full text-xs font-semibold uppercase">
            AI Multi-Document Matrix
          </span>
          <h1 className="text-2xl font-bold mt-1">Smart Document &amp; Spec Comparison Engine</h1>
          <p className="text-sm text-slate-300 mt-1">
            Compare mobile phone specs, HR leave policies, insurance plans, or contracts side-by-side with AI-powered winner verdicts.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">1. Select 2 to 4 Documents to Compare</h2>
          <span className="text-xs font-semibold text-slate-500">{selectedIds.length} selected</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {documents.map((doc: any) => {
            const isSelected = selectedIds.includes(doc.id);
            return (
              <div
                key={doc.id}
                onClick={() => {
                  if (isSelected) {
                    setSelectedIds(selectedIds.filter(id => id !== doc.id));
                  } else if (selectedIds.length < 4) {
                    setSelectedIds([...selectedIds, doc.id]);
                  }
                }}
                className={`p-4 rounded-xl border transition cursor-pointer flex items-start justify-between ${
                  isSelected ? 'border-[#087F70] bg-emerald-50/40 shadow-sm' : 'border-slate-200 bg-slate-50/50 hover:border-slate-300'
                }`}
              >
                <div className="pr-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {doc.domain_category && (
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-100 text-[#087F70]">
                        {doc.domain_category.replace('_', ' ')}
                      </span>
                    )}
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      {doc.document_type.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-slate-900 mt-1">{doc.title}</p>
                  <p className="text-xs text-slate-500 mt-1">Score: {doc.fairness_score}/100</p>
                </div>
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => {}}
                  className="rounded text-[#087F70] focus:ring-[#087F70] mt-1"
                />
              </div>
            );
          })}
        </div>

        <div className="space-y-2 pt-2 border-t border-slate-100">
          <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
            2. What matters most to you? (Optional)
          </label>
          <input
            type="text"
            placeholder="e.g., Which phone has better battery & camera? / Which HR policy has better leave carry-forward?"
            value={userGoal}
            onChange={(e) => setUserGoal(e.target.value)}
            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#087F70]/20 focus:border-[#087F70]"
          />
          <div className="flex flex-wrap gap-2 pt-1">
            {quickGoals.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setUserGoal(g)}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:text-[#087F70] text-[11px] font-medium text-slate-600 transition"
              >
                + {g}
              </button>
            ))}
          </div>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
            {errorMsg}
          </div>
        )}

        <button
          onClick={handleCompare}
          disabled={selectedIds.length < 2 || loading}
          className="px-6 py-3 bg-[#087F70] hover:bg-[#076b5e] text-white font-medium rounded-xl shadow-lg transition flex items-center gap-2 text-sm disabled:opacity-50"
        >
          {loading ? 'Analyzing & Comparing with Gemini AI...' : <><Sparkles className="w-4 h-4" /> Run AI Side-by-Side Comparison</>}
        </button>
      </div>

      {comparisonResult && (
        <div className="space-y-6">
          {/* Winner Spotlight */}
          {comparisonResult.winner_name && (
            <div className="bg-gradient-to-r from-[#087F70] to-[#0b9685] rounded-2xl p-6 text-white shadow-lg flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
                <Trophy className="w-6 h-6 text-amber-300" />
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider bg-white/20 px-2.5 py-0.5 rounded-full">
                  Best Match / Winner
                </span>
                <h2 className="text-xl font-extrabold mt-1">{comparisonResult.winner_name}</h2>
                <p className="text-sm text-emerald-50 mt-1">{comparisonResult.winner_reason}</p>
              </div>
            </div>
          )}

          {/* Matrix Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <GitCompare className="w-5 h-5 text-[#087F70]" />
                {comparisonResult.title}
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th className="p-3 text-xs font-bold uppercase text-slate-600">Criterion</th>
                    {selectedIds.map(id => {
                      const doc = documents.find(d => d.id === id);
                      const isWinner = comparisonResult.winner_id === id;
                      return (
                        <th key={id} className="p-3 text-xs font-bold uppercase text-slate-900">
                          <div className="flex items-center gap-1.5">
                            <span>{doc?.title}</span>
                            {isWinner && (
                              <span className="px-2 py-0.5 bg-emerald-100 text-[#087F70] rounded-full text-[10px]">
                                Winner
                              </span>
                            )}
                          </div>
                        </th>
                      );
                    })}
                    <th className="p-3 text-xs font-bold uppercase text-slate-500">Insight</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {(comparisonResult.attributes || []).map((attr: any, idx: number) => (
                    <tr key={idx} className="hover:bg-slate-50/70">
                      <td className="p-3 font-semibold text-slate-800">{attr.name}</td>
                      {selectedIds.map(id => {
                        const isBest = attr.best_doc_id && attr.best_doc_id === id;
                        return (
                          <td
                            key={id}
                            className={`p-3 font-mono ${
                              isBest ? 'bg-emerald-50/70 text-[#087F70] font-bold' : 'text-slate-800'
                            }`}
                          >
                            <div className="flex items-center gap-1.5">
                              <span>{attr.values?.[id] ?? '—'}</span>
                              {isBest && <CheckCircle2 className="w-3.5 h-3.5 text-[#087F70] shrink-0" />}
                            </div>
                          </td>
                        );
                      })}
                      <td className="p-3 text-slate-500">{attr.notes || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pros & Cons Grid */}
            {comparisonResult.pros_cons && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                {selectedIds.map(id => {
                  const doc = documents.find(d => d.id === id);
                  const pc = comparisonResult.pros_cons[id];
                  if (!pc) return null;
                  return (
                    <div key={id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 space-y-3">
                      <h3 className="text-sm font-bold text-slate-900">{doc?.title}</h3>
                      {pc.pros && pc.pros.length > 0 && (
                        <div>
                          <p className="text-[11px] font-bold uppercase text-[#087F70] flex items-center gap-1 mb-1">
                            <ThumbsUp className="w-3.5 h-3.5" /> Strengths
                          </p>
                          <ul className="list-disc list-inside text-xs text-slate-700 space-y-0.5">
                            {pc.pros.map((p: string, i: number) => <li key={i}>{p}</li>)}
                          </ul>
                        </div>
                      )}
                      {pc.cons && pc.cons.length > 0 && (
                        <div>
                          <p className="text-[11px] font-bold uppercase text-[#DC6157] flex items-center gap-1 mb-1">
                            <ThumbsDown className="w-3.5 h-3.5" /> Limitations / Watch-outs
                          </p>
                          <ul className="list-disc list-inside text-xs text-slate-700 space-y-0.5">
                            {pc.cons.map((c: string, i: number) => <li key={i}>{c}</li>)}
                          </ul>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-[#087F70] space-y-1">
              <p className="font-bold">AI Final Recommendation:</p>
              <p>{comparisonResult.recommendation}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
