import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MessageSquareCode, Sparkles, Copy, Check, Send, ShieldAlert } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function NegotiationStudioPage() {
  const [searchParams] = useSearchParams();
  const clauseId = searchParams.get('clauseId');

  const [originalText, setOriginalText] = useState('The room rent in hospital is capped at 1% of Sum Insured per day with proportionate deductions on associated medical expenses.');
  const [riskExplanation, setRiskExplanation] = useState('Triggers heavy out-of-pocket losses on surgeon and ICU fees.');
  const [tone, setTone] = useState<'professional' | 'polite' | 'assertive' | 'concise'>('professional');
  const [negotiation, setNegotiation] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const generateNegotiation = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/negotiations/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clause_id: clauseId || 'clause-1',
          original_text: originalText,
          risk_explanation: riskExplanation,
          tone
        })
      });
      const data = await res.json();
      setNegotiation(data);
      setLoading(false);
    } catch (error) {
      console.error(error);
      setLoading(false);
    }
  };

  useEffect(() => {
    generateNegotiation();
  }, [tone]);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    confetti({ particleCount: 50, spread: 60, origin: { y: 0.8 } });
    setTimeout(() => setCopied(false), 2000);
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
            Generate balanced counter-proposals, talking points, and ready-to-send emails and WhatsApp messages.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Input Clause Form */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Target Clause</h2>
          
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

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase mb-2">Negotiation Tone</label>
            <div className="grid grid-cols-2 gap-2">
              {(['professional', 'polite', 'assertive', 'concise'] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTone(t)}
                  className={`py-2 px-3 rounded-xl text-xs font-bold capitalize transition ${
                    tone === t ? 'bg-[#087F70] text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={generateNegotiation}
            disabled={loading}
            className="w-full py-3 bg-[#087F70] hover:bg-[#076b5e] text-white font-medium rounded-xl shadow-lg transition flex items-center justify-center gap-2 text-sm disabled:opacity-50"
          >
            {loading ? 'Generating AI Counter-Proposal...' : <><Sparkles className="w-4 h-4" /> Regenerate Counter-Clause</>}
          </button>
        </div>

        {/* AI Counter-Proposal Output */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
          <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">AI Proposed Counter-Draft</h2>

          {negotiation ? (
            <div className="space-y-6">
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#087F70] uppercase">Proposed Balanced Replacement</span>
                  <button
                    onClick={() => handleCopy(negotiation.proposed_replacement)}
                    className="flex items-center gap-1 text-xs font-semibold text-[#087F70] hover:underline"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p className="text-xs font-mono text-slate-900 bg-white p-3 rounded-lg border border-emerald-100">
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

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Ready-to-Send Email Template</h3>
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs font-mono text-slate-800 whitespace-pre-wrap">
                  {negotiation.email_template}
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-slate-400 text-sm">Generating negotiation templates...</div>
          )}
        </div>
      </div>
    </div>
  );
}
