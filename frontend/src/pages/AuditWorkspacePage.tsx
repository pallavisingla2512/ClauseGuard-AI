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
  Clock
} from 'lucide-react';

export default function AuditWorkspacePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [documentData, setDocumentData] = useState<any>(null);
  const [clauses, setClauses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'risks' | 'financial' | 'obligations' | 'citations'>('overview');
  const [selectedClause, setSelectedClause] = useState<any>(null);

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
          <ArrowLeft className="w-4 h-4" /> Back to Vault
        </button>
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate(`/simulator?docId=${id}`)}
            className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-[#087F70] rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <Calculator className="w-4 h-4" /> Simulate Financials
          </button>
          <button
            onClick={() => navigate(`/negotiation?clauseId=${selectedClause?.id}`)}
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
                  className={`p-3 rounded-xl border transition cursor-pointer ${
                    selectedClause?.id === c.id
                      ? 'border-[#087F70] bg-emerald-50/50 shadow-sm'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-sans text-[11px] font-bold text-slate-900">{c.section_title}</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      c.severity === 'high' ? 'bg-red-50 text-[#DC6157]' : c.severity === 'medium' ? 'bg-amber-50 text-[#D9A13D]' : 'bg-emerald-50 text-[#087F70]'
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
                <span className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                  documentData.fairness_score >= 70 ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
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
                className={`py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition ${
                  activeTab === tab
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

                      <div className="pt-2 flex justify-end">
                        <button
                          onClick={() => navigate(`/negotiation?clauseId=${selectedClause.id}`)}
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
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Identified Risk Findings</h3>
                {clauses.map((c: any) => (
                  <div key={c.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          c.severity === 'high' ? 'bg-red-50 text-[#DC6157]' : 'bg-amber-50 text-[#D9A13D]'
                        }`}>
                          {c.severity} risk
                        </span>
                        <span className="text-xs font-bold text-slate-900">{c.section_title}</span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{c.plain_explanation}</p>
                    </div>
                    <button
                      onClick={() => navigate(`/negotiation?clauseId=${c.id}`)}
                      className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-100 shrink-0"
                    >
                      Fix Clause
                    </button>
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
    </div>
  );
}
