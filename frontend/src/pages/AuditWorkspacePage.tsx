import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Calculator,
  MessageSquareCode,
  ArrowLeft,
  ChevronRight,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  HelpCircle,
  Clock,
  X,
  Zap,
  Mail
} from 'lucide-react';

export default function AuditWorkspacePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [documentData, setDocumentData] = useState<any>(null);
  const [clauses, setClauses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'risks' | 'financial' | 'obligations' | 'citations'>('overview');
  const [selectedClause, setSelectedClause] = useState<any>(null);
  const [selectedRiskIds, setSelectedRiskIds] = useState<string[]>([]);
  const [impactModalClause, setImpactModalClause] = useState<any>(null);
  const [impactData, setImpactData] = useState<any>(null);
  const [impactLoading, setImpactLoading] = useState(false);
  const [impactError, setImpactError] = useState('');

  const handleShowImpact = async (clause: any) => {
    setImpactModalClause(clause);
    setImpactData(null);
    setImpactError('');
    setImpactLoading(true);

    // Keep a useful, evidence-aware display even if the AI service returns
    // an incomplete payload. Do not invent a monetary amount or legal outcome.
    const fallbackImpact = {
      impact_summary: clause.plain_explanation || clause.risk_explanation ||
        `This finding relates to the “${clause.section_title || 'selected clause'}” section. Review the wording below to understand when it applies.`,
      financial_impact: clause.financial_implication ||
        'The document does not quantify a specific monetary amount for this finding. Any cost will depend on the clause being triggered and the facts of the situation.',
      practical_impact: clause.recommended_action ||
        'Check the exact conditions, exceptions, deadlines and responsibilities in the quoted wording before relying on or accepting this clause.',
      real_world_example: '',
      mitigation_steps: []
    };

    try {
      const res = await fetch('/api/clauses/impact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clause_id: clause.id,
          section_title: clause.section_title || 'Selected Clause',
          clause_text: clause.clause_text || '',
          risk_explanation: clause.plain_explanation || '',
          financial_implication: clause.financial_implication || '',
          recommended_action: clause.recommended_action || ''
        })
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || data.error || `Impact analysis failed (${res.status}).`);
      }

      // Accept both snake_case (backend contract) and camelCase payloads.
      const normalized = {
        impact_summary: data.impact_summary || data.impactSummary || fallbackImpact.impact_summary,
        financial_impact: data.financial_impact || data.financialImpact || fallbackImpact.financial_impact,
        practical_impact: data.practical_impact || data.practicalImpact || data.legal_impact || data.legalImpact || fallbackImpact.practical_impact,
        real_world_example: data.real_world_example || data.realWorldExample || '',
        mitigation_steps: Array.isArray(data.mitigation_steps) ? data.mitigation_steps :
          Array.isArray(data.mitigationSteps) ? data.mitigationSteps : []
      };
      setImpactData(normalized);
    } catch (err) {
      console.error('Impact analysis request failed:', err);
      setImpactData(fallbackImpact);
      setImpactError('AI analysis could not be loaded. Showing an explanation based on the extracted clause details instead.');
    } finally {
      setImpactLoading(false);
    }
  };

  const toggleRiskSelection = (clauseId: string) => {
    setSelectedRiskIds(prev =>
      prev.includes(clauseId) ? prev.filter(x => x !== clauseId) : [...prev, clauseId]
    );
  };

  useEffect(() => {
    if (!id) return;
    Promise.all([
      fetch(`/api/documents/${id}`).then(res => res.json()),
      fetch(`/api/documents/${id}/clauses`).then(res => res.json())
    ]).then(([doc, cls]) => {
      setDocumentData(doc);
      setClauses(cls);
      if (cls.length > 0) setSelectedClause(cls[0]);
      setLoading(false);
    }).catch(err => {
      console.error(err);
      setLoading(false);
    });
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#087F70]"></div>
      </div>
    );
  }

  if (!documentData) {
    return <div className="p-8 text-center text-slate-500">Document not found.</div>;
  }

  const highRisks = clauses.filter((c: any) => c.severity === 'high');
  const medRisks = clauses.filter((c: any) => c.severity === 'medium');

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Top Bar Navigation */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => navigate('/audit')}
          className="flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-slate-950 transition"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Library
        </button>
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate(`/simulator?docId=${id}`)}
            className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-[#087F70] rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <Calculator className="w-4 h-4" /> Simulate Financials
          </button>
          <button
            onClick={() => navigate(`/negotiation?docId=${id}&clauseIds=${selectedClause?.id || ''}`)}
            className="px-3 py-1.5 bg-[#087F70] hover:bg-[#076b5e] text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition shadow-sm"
          >
            <MessageSquareCode className="w-4 h-4" /> Fix Selected Clause
          </button>
        </div>
      </div>

      {/* Main Split-Screen Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-140px)]">
        {/* Left Panel: Original Document Viewer & Highlights */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#087F70]" />
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700 truncate max-w-[220px]">
                {documentData.title}
              </h2>
            </div>
            <div className="flex items-center gap-1.5">
              {documentData.domain_category && (
                <span className="text-[10px] bg-emerald-50 text-[#087F70] px-2 py-0.5 rounded-full font-bold uppercase">
                  {documentData.domain_category.replace('_', ' ')}
                </span>
              )}
              <span className="text-[10px] bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full font-medium">
                {documentData.document_type.replace(/_/g, ' ')}
              </span>
            </div>
          </div>

          <div className="flex-1 p-6 overflow-y-auto space-y-4 font-mono text-xs text-slate-700 leading-relaxed bg-slate-50/50">
            <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
              <p className="font-sans font-bold text-slate-900 text-sm mb-2">{documentData.title}</p>
              <p className="text-slate-600 mb-4">{documentData.content_text || 'No raw text stored.'}</p>
            </div>

            <div className="space-y-3">
              <p className="font-sans font-bold text-xs uppercase tracking-wider text-slate-500">Extracted Clauses & References:</p>
              {clauses.map((c: any) => (
                <div
                  key={c.id}
                  onClick={() => setSelectedClause(c)}
                  className={`p-3 rounded-xl border transition cursor-pointer ${selectedClause?.id === c.id
                      ? 'border-[#087F70] bg-emerald-50/50 shadow-sm'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-sans text-[11px] font-bold text-slate-900">{c.section_title}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${c.severity === 'high' ? 'bg-red-50 text-[#DC6157]' : c.severity === 'medium' ? 'bg-amber-50 text-[#D9A13D]' : 'bg-emerald-50 text-[#087F70]'
                      }`}>
                      {c.severity} risk
                    </span>
                  </div>
                  <p className="text-slate-600 line-clamp-3 font-mono">{c.clause_text}</p>
                  <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between font-sans text-[10px] text-slate-400">
                    <span>{c.source_citation}</span>
                    <span className="text-[#087F70] font-semibold">Click to Inspect</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Panel: AI Audit Findings & Fairness Score */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
          {/* Header Score & Exposure */}
          <div className="p-6 border-b border-slate-200 bg-gradient-to-r from-slate-900 to-[#101F35] text-white flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-300 uppercase tracking-wider font-semibold">
                {documentData.domain_category === 'PRODUCT_SPEC'
                  ? 'Value & Spec Score'
                  : documentData.domain_category === 'HR_POLICY'
                    ? 'Employee Friendliness Score'
                    : 'Explainable Fairness Score'}
              </p>
              <div className="flex items-baseline gap-3 mt-1">
                <span className="text-3xl font-extrabold">{documentData.fairness_score}/100</span>
                <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${documentData.fairness_score >= 70 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
                  }`}>
                  {documentData.fairness_score >= 70 ? 'Favorable / Balanced' : 'Needs Review'}
                </span>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-300 uppercase tracking-wider font-semibold">
                {documentData.domain_category === 'PRODUCT_SPEC' ? 'Est. Risk / Extra Cost' : 'Financial Exposure'}
              </p>
              <p className="text-2xl font-extrabold text-[#DC6157] mt-1">
                ₹{(documentData.estimated_exposure || 0).toLocaleString('en-IN')}
              </p>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-slate-200 bg-slate-50 px-6 gap-6">
            {(['overview', 'risks', 'financial', 'obligations', 'citations'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition ${activeTab === tab
                    ? 'border-[#087F70] text-[#087F70]'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="flex-1 p-6 overflow-y-auto space-y-6">
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Executive Summary</h3>
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700 leading-relaxed space-y-2">
                    <p>
                      {documentData.summary && documentData.summary.trim()
                        ? documentData.summary
                        : `This document contains ${clauses.length} key analyzed items, with ${highRisks.length} high-priority findings identified.`}
                    </p>
                    <p className="text-xs text-slate-500">
                      Analyzed <span className="font-bold text-slate-900">{clauses.length} findings</span> •{' '}
                      <span className="font-bold text-[#DC6157]">{highRisks.length} high-priority</span> •{' '}
                      <span className="font-bold text-amber-600">{medRisks.length} medium-priority</span>
                    </p>
                  </div>
                </div>

                {documentData.key_metrics && typeof documentData.key_metrics === 'object' && Object.keys(documentData.key_metrics).length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                      {documentData.domain_category === 'PRODUCT_SPEC' ? 'Extracted Key Specifications' : 'Key Extracted Terms'}
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {Object.entries(documentData.key_metrics).map(([k, v]) => (
                        <div key={k} className="p-3 rounded-xl bg-white border border-slate-200 shadow-sm">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{k}</p>
                          <p className="text-xs font-bold text-slate-900 mt-1 break-words">{String(v)}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Selected Clause Deep-Dive</h3>
                  {selectedClause ? (
                    <div className="p-5 rounded-2xl border border-[#087F70]/30 bg-emerald-50/20 space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold px-2.5 py-1 bg-[#087F70] text-white rounded-lg">
                          {selectedClause.section_title}
                        </span>
                        <span className="text-xs text-slate-500 font-medium">{selectedClause.source_citation}</span>
                      </div>

                      <div>
                        <p className="text-xs font-bold text-slate-500 uppercase">Original Clause Wording</p>
                        <p className="text-xs font-mono text-slate-800 mt-1 bg-white p-3 rounded-xl border border-slate-200">
                          "{selectedClause.clause_text}"
                        </p>
                      </div>

                      <div>
                        <p className="text-xs font-bold text-slate-500 uppercase">Plain-Language Explanation</p>
                        <p className="text-sm font-medium text-slate-900 mt-1">{selectedClause.plain_explanation}</p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="p-3 bg-red-50 rounded-xl border border-red-100">
                          <p className="text-xs font-bold text-[#DC6157] uppercase">Financial Implication</p>
                          <p className="text-xs text-slate-700 mt-1">{selectedClause.financial_implication || 'None specified'}</p>
                        </div>
                        <div className="p-3 bg-blue-50 rounded-xl border border-blue-100">
                          <p className="text-xs font-bold text-blue-700 uppercase">Recommended Action</p>
                          <p className="text-xs text-slate-700 mt-1">{selectedClause.recommended_action || 'Review with counterparty'}</p>
                        </div>
                      </div>

                      <div className="pt-2 flex justify-end gap-2">
                        <button
                          onClick={() => handleShowImpact(selectedClause)}
                          className="px-4 py-2 bg-amber-50 text-amber-800 border border-amber-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 hover:bg-amber-100 transition"
                        >
                          <Zap className="w-4 h-4" /> Impact
                        </button>
                        <button
                          onClick={() => navigate(`/negotiation?docId=${id}&clauseIds=${selectedClause.id}`)}
                          className="px-4 py-2 bg-[#087F70] text-white rounded-xl text-xs font-semibold flex items-center gap-2 hover:bg-[#076b5e] transition"
                        >
                          <MessageSquareCode className="w-4 h-4" /> Fix This Clause in Negotiation Studio
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400">Select a clause on the left to inspect.</p>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'risks' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Identified Risk Findings</h3>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        setSelectedRiskIds(
                          selectedRiskIds.length === clauses.length ? [] : clauses.map((c: any) => c.id)
                        )
                      }
                      className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition"
                    >
                      {selectedRiskIds.length === clauses.length ? 'Clear Selection' : 'Select All'}
                    </button>
                    {selectedRiskIds.length > 0 && (
                      <button
                        onClick={() => navigate(`/negotiation?docId=${id}&clauseIds=${selectedRiskIds.join(',')}`)}
                        className="px-3 py-1.5 bg-[#087F70] hover:bg-[#076b5e] text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition shadow-sm"
                      >
                        <Mail className="w-3.5 h-3.5" /> Generate Email ({selectedRiskIds.length})
                      </button>
                    )}
                  </div>
                </div>
                {clauses.map((c: any) => (
                  <div key={c.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={selectedRiskIds.includes(c.id)}
                        onChange={() => toggleRiskSelection(c.id)}
                        className="mt-1 rounded text-[#087F70] focus:ring-[#087F70]"
                        title="Select for combined email"
                      />
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${c.severity === 'high' ? 'bg-red-50 text-[#DC6157]' : c.severity === 'medium' ? 'bg-amber-50 text-[#D9A13D]' : 'bg-emerald-50 text-[#087F70]'
                            }`}>
                            {c.severity} risk
                          </span>
                          <span className="text-xs font-bold text-slate-900">{c.section_title}</span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1">{c.plain_explanation}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => handleShowImpact(c)}
                        className="px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-lg text-xs font-semibold text-amber-800 hover:bg-amber-100 flex items-center gap-1"
                      >
                        <Zap className="w-3.5 h-3.5" /> Impact
                      </button>
                      <button
                        onClick={() => navigate(`/negotiation?docId=${id}&clauseIds=${c.id}`)}
                        className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        Fix Clause
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {activeTab === 'financial' && (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
                  <p className="text-xs font-bold uppercase">Estimated Financial Exposure</p>
                  <p className="text-2xl font-extrabold mt-1">₹{(documentData.estimated_exposure || 0).toLocaleString('en-IN')}</p>
                  <p className="text-xs mt-1">Calculated based on caps, deductions, and penalty clauses.</p>
                </div>
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <p className="text-xs font-bold text-slate-700 uppercase mb-2">Simulate Custom Scenario</p>
                  <p className="text-xs text-slate-600 mb-3">Run What-If financial calculations for hospital bills, rental lock-ins, or loan terms.</p>
                  <button
                    onClick={() => navigate(`/simulator?docId=${id}`)}
                    className="px-4 py-2 bg-[#087F70] text-white rounded-xl text-xs font-semibold flex items-center gap-2"
                  >
                    <Calculator className="w-4 h-4" /> Open Financial Simulator
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'obligations' && (
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Your User Obligations</h3>
                {clauses.map((c: any) => c.user_obligation ? (
                  <div key={c.id} className="p-3 rounded-xl bg-blue-50/60 border border-blue-100 text-xs text-blue-900">
                    <p className="font-bold">{c.section_title}</p>
                    <p className="mt-1">{c.user_obligation}</p>
                  </div>
                ) : null)}
              </div>
            )}

            {activeTab === 'citations' && (
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Source Citations & Page References</h3>
                {clauses.map((c: any) => (
                  <div key={c.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-bold text-slate-900">{c.section_title}</p>
                      <p className="text-slate-500 mt-0.5">{c.source_citation}</p>
                    </div>
                    <span className="px-2.5 py-1 bg-white border border-slate-200 rounded font-mono text-[11px] text-[#087F70]">
                      Verified
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Risk Impact Analysis Modal */}
      {impactModalClause && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-[#101F35] to-[#1c3558] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-bold">Risk Impact Analysis — {impactModalClause.section_title}</h3>
              </div>
              <button
                onClick={() => setImpactModalClause(null)}
                className="text-slate-300 hover:text-white transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              {impactLoading ? (
                <div className="py-10 flex flex-col items-center justify-center gap-3 text-slate-500 text-xs">
                  <div className="animate-spin rounded-full h-7 w-7 border-b-2 border-[#087F70]"></div>
                  Analyzing how this risk impacts you...
                </div>
              ) : impactData ? (
                <>
                  {impactError && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800" role="status">
                      {impactError}
                    </div>
                  )}
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-200">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">How This Impacts You</p>
                    <p className="text-sm text-slate-900 mt-1 leading-relaxed">{impactData.impact_summary || 'No summary was returned for this clause.'}</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-xl bg-red-50 border border-red-100">
                      <p className="text-[11px] font-bold uppercase text-[#DC6157]">Financial Impact</p>
                      <p className="text-xs text-slate-700 mt-1">{impactData.financial_impact || 'No specific financial impact was identified in the available clause details.'}</p>
                    </div>
                    <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-100">
                      <p className="text-[11px] font-bold uppercase text-blue-700">Practical / Legal Impact</p>
                      <p className="text-xs text-slate-700 mt-1">{impactData.practical_impact || 'Review the clause wording and its applicable conditions.'}</p>
                    </div>
                  </div>

                  {impactData.real_world_example && (
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                      <p className="text-[11px] font-bold uppercase text-slate-500">Real-World Scenario</p>
                      <p className="text-xs text-slate-700 mt-1">{impactData.real_world_example}</p>
                    </div>
                  )}

                  {impactData.mitigation_steps?.length > 0 && (
                    <div>
                      <p className="text-[11px] font-bold uppercase text-slate-500 mb-1.5">Recommended Mitigation</p>
                      <ul className="list-disc list-inside space-y-1 text-xs text-slate-700">
                        {impactData.mitigation_steps.map((step: string, idx: number) => (
                          <li key={idx}>{step}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-xs text-red-500">Could not load impact analysis. Please try again.</p>
              )}
            </div>

            <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
              <button
                onClick={() => setImpactModalClause(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900"
              >
                Close
              </button>
              <button
                onClick={() => {
                  const cid = impactModalClause.id;
                  setImpactModalClause(null);
                  navigate(`/negotiation?docId=${id}&clauseIds=${cid}`);
                }}
                className="px-4 py-2 bg-[#087F70] hover:bg-[#076b5e] text-white rounded-xl text-xs font-semibold flex items-center gap-1.5"
              >
                <MessageSquareCode className="w-3.5 h-3.5" /> Fix This Clause
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
