import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Sparkles, Copy, Check, Mail } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function NegotiationStudioPage() {
  const [searchParams] = useSearchParams();
  const initialDocId = searchParams.get('docId') || '';
  const initialClauseIdsParam = searchParams.get('clauseIds') || searchParams.get('clauseId') || '';

  const [documents, setDocuments] = useState<any[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string>(initialDocId);
  const [docClauses, setDocClauses] = useState<any[]>([]);
  const [selectedClauseIds, setSelectedClauseIds] = useState<string[]>(
    initialClauseIdsParam ? initialClauseIdsParam.split(',').filter(Boolean) : []
  );

  const [originalText, setOriginalText] = useState(
    'The room rent in hospital is capped at 1% of Sum Insured per day with proportionate deductions on associated medical expenses.'
  );
  const [riskExplanation, setRiskExplanation] = useState(
    'Triggers heavy out-of-pocket losses on surgeon and ICU fees.'
  );
  const [negotiation, setNegotiation] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/documents')
      .then(res => res.json())
      .then((docs: any[]) => {
        setDocuments(docs);
        if (!selectedDocId && docs.length > 0) {
          setSelectedDocId(docs[0].id);
        }
      })
      .catch(err => console.error(err));
  }, []);

  useEffect(() => {
    if (!selectedDocId) return;
    fetch(`/api/documents/${selectedDocId}/clauses`)
      .then(res => res.json())
      .then((cls: any[]) => {
        setDocClauses(cls);
        if (initialClauseIdsParam && selectedDocId === initialDocId) {
          const requested = initialClauseIdsParam.split(',').filter(Boolean);
          const valid = cls.filter(c => requested.includes(c.id)).map(c => c.id);
          if (valid.length > 0) {
            setSelectedClauseIds(valid);
            setNegotiation(null);
            return;
          }
        }
        setSelectedClauseIds([]);
        setNegotiation(null);
      })
      .catch(err => console.error(err));
  }, [selectedDocId]);

  const generateForClauses = async (clausesToUse: any[], docIdOverride?: string) => {
    setLoading(true);
    try {
      const useMulti = clausesToUse.length > 0;
      const payload = useMulti
        ? {
          document_id: docIdOverride || selectedDocId || 'doc-health-01',
          clause_id: clausesToUse.map(c => c.id).join(','),
          tone: 'polite',
          clauses: clausesToUse.map(c => ({
            section_title: c.section_title,
            original_text: c.clause_text,
            risk_explanation: c.plain_explanation
          }))
        }
        : {
          document_id: docIdOverride || selectedDocId || 'doc-health-01',
          clause_id: 'clause-custom',
          original_text: originalText,
          risk_explanation: riskExplanation,
          tone: 'polite'
        };

      const res = await fetch('/api/negotiations/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      setNegotiation(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = () => {
    const selected = docClauses.filter(c => selectedClauseIds.includes(c.id));
    generateForClauses(selected);
  };

  const toggleClause = (id: string) => {
    setSelectedClauseIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    confetti({ particleCount: 50, spread: 60, origin: { y: 0.8 } });
    setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="bg-gradient-to-r from-[#101F35] to-[#1c3558] rounded-2xl p-6 text-white shadow-xl flex items-center justify-between">
        <div>
          <span className="px-2.5 py-0.5 bg-[#087F70] text-white rounded-full text-xs font-semibold uppercase">
            Fix This Clause
          </span>
          <h1 className="text-2xl font-bold mt-1">Negotiation Studio</h1>
          <p className="text-sm text-slate-300 mt-1">
            Select one or more risks to generate a balanced counter-proposal and one simple, email in one go.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Input Clause / Multi-Risk Selector */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">Select Risks to Address</h2>
            {docClauses.length > 0 && (
              <button
                onClick={() =>
                  setSelectedClauseIds(
                    selectedClauseIds.length === docClauses.length ? [] : docClauses.map(c => c.id)
                  )
                }
                className="text-xs font-semibold text-[#087F70] hover:underline"
              >
                {selectedClauseIds.length === docClauses.length ? 'Clear All' : 'Select All Risks'}
              </button>
            )}
          </div>

          {documents.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Document</label>
              <select
                value={selectedDocId}
                onChange={(e) => setSelectedDocId(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800"
              >
                {documents.map((doc: any) => (
                  <option key={doc.id} value={doc.id}>{doc.title}</option>
                ))}
              </select>
            </div>
          )}

          {docClauses.length > 0 ? (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {docClauses.map((c: any) => {
                const checked = selectedClauseIds.includes(c.id);
                return (
                  <label
                    key={c.id}
                    className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition ${checked
                      ? 'border-[#087F70] bg-emerald-50/40'
                      : 'border-slate-200 bg-slate-50/50 hover:border-slate-300'
                      }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleClause(c.id)}
                      className="mt-0.5 rounded text-[#087F70] focus:ring-[#087F70]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 truncate">{c.section_title}</span>
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase shrink-0 ${c.severity === 'high' ? 'bg-red-50 text-[#DC6157]' : c.severity === 'medium' ? 'bg-amber-50 text-[#D9A13D]' : 'bg-emerald-50 text-[#087F70]'
                          }`}>
                          {c.severity}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">{c.plain_explanation}</p>
                    </div>
                  </label>
                );
              })}
            </div>
          ) : (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Original Clause Wording</label>
                <textarea
                  rows={4}
                  value={originalText}
                  onChange={(e) => setOriginalText(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Risk Explanation</label>
                <input
                  type="text"
                  value={riskExplanation}
                  onChange={(e) => setRiskExplanation(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            </>
          )}

          {docClauses.length > 0 && selectedClauseIds.length === 0 && (
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
              Please select one or more risks above to generate a email.
            </p>
          )}

          <button
            onClick={handleGenerate}
            disabled={loading || (docClauses.length > 0 && selectedClauseIds.length === 0)}
            className="w-full py-3 bg-[#087F70] hover:bg-[#076b5e] text-white font-medium rounded-xl shadow-lg transition flex items-center justify-center gap-2 text-sm disabled:opacity-50"
          >
            {loading ? (
              'Generating Email...'
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                {selectedClauseIds.length > 1
                  ? `Generate One Email (${selectedClauseIds.length} Risks)`
                  : 'Generate Email & Counter-Clause'}
              </>
            )}
          </button>
        </div>

        {/* AI Counter-Proposal Output */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-slate-900">AI Proposed Counter-Draft & Email</h2>
            {selectedClauseIds.length > 0 && (
              <span className="text-xs font-semibold px-2.5 py-1 bg-emerald-50 text-[#087F70] rounded-full">
                {selectedClauseIds.length} {selectedClauseIds.length === 1 ? 'Risk' : 'Risks'} Included
              </span>
            )}
          </div>

          {negotiation ? (
            <div className="space-y-6">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-[#087F70]" /> Ready-to-Send Email
                  </h3>
                  <button
                    onClick={() => handleCopy(negotiation.email_template || '', 'email')}
                    className="flex items-center gap-1 text-xs font-semibold text-[#087F70] hover:underline"
                  >
                    {copiedKey === 'email' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedKey === 'email' ? 'Copied Email' : 'Copy Email'}
                  </button>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs font-mono text-slate-800 whitespace-pre-wrap leading-relaxed">
                  {negotiation.email_template}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#087F70] uppercase">Proposed Balanced Replacement</span>
                  <button
                    onClick={() => handleCopy(negotiation.proposed_replacement || '', 'replacement')}
                    className="flex items-center gap-1 text-xs font-semibold text-[#087F70] hover:underline"
                  >
                    {copiedKey === 'replacement' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedKey === 'replacement' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="text-xs font-mono text-slate-900 bg-white p-3 rounded-lg border border-emerald-100 whitespace-pre-wrap">
                  {negotiation.proposed_replacement}
                </p>
              </div>

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Talking Points</h3>
                <ul className="list-disc list-inside space-y-1 text-xs text-slate-700">
                  {negotiation.talking_points?.map((pt: string, idx: number) => (
                    <li key={idx}>{pt}</li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-slate-400 text-sm">
              Select one or more risks and click Generate to create a email.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
