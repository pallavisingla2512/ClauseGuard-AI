import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileText,
  AlertTriangle,
  ShieldAlert,
  Clock,
  TrendingUp,
  ArrowUpRight,
  Plus,
  Calculator,
  GitCompare,
  MessageSquareCode,
  FileSearch,
  CheckCircle2,
  ChevronRight,
  Zap
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell
} from 'recharts';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/dashboard')
      .then(res => res.json())
      .then(data => {
        setStats(data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#087F70]"></div>
      </div>
    );
  }

  const riskData = [
    { name: 'High Risk', count: stats?.risk_summary?.high || 0, color: '#DC6157' },
    { name: 'Medium Risk', count: stats?.risk_summary?.medium || 0, color: '#D9A13D' },
    { name: 'Low Risk', count: stats?.risk_summary?.low || 0, color: '#087F70' },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-[#101F35] to-[#1c3558] rounded-2xl p-6 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 bg-[#087F70] text-white rounded-full text-xs font-semibold tracking-wide uppercase">
              ClauseGuard AI Active
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Contract Intelligence & Risk Shield</h1>
          <p className="text-sm text-slate-300 mt-1 max-w-2xl">
            AI-powered document intelligence protecting you against hidden financial traps, unfair lock-ins, and one-sided clauses.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to="/audit"
            className="px-4 py-2.5 bg-[#087F70] hover:bg-[#076b5e] text-white font-medium rounded-xl shadow-lg transition flex items-center gap-2 text-sm"
          >
            <Plus className="w-4 h-4" />
            Audit New Document
          </Link>
        </div>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Audited Documents</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">{stats?.total_documents || 0}</h3>
            <p className="text-xs text-emerald-600 font-medium mt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> 100% RAG Indexed
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <FileText className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">High-Risk Findings</p>
            <h3 className="text-2xl font-bold text-[#DC6157] mt-1">{stats?.risk_summary?.high || 0}</h3>
            <p className="text-xs text-slate-500 mt-1">Requires negotiation</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-red-50 text-[#DC6157] flex items-center justify-center">
            <ShieldAlert className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Potential Exposure</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">
              ₹{(stats?.total_exposure || 0).toLocaleString('en-IN')}
            </h3>
            <p className="text-xs text-amber-600 font-medium mt-1">Financial trap risk</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-[#D9A13D] flex items-center justify-center">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Active Deadlines</p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">{stats?.upcoming_deadlines_count || 0}</h3>
            <p className="text-xs text-blue-600 font-medium mt-1">Free-look & renewals</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Clock className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Quick Action Hub */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Link
          to="/simulator"
          className="bg-white p-4 rounded-2xl border border-slate-200 hover:border-[#087F70] shadow-sm hover:shadow-md transition group flex items-center gap-3"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#087F70] flex items-center justify-center group-hover:bg-[#087F70] group-hover:text-white transition">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">Financial Simulator</p>
            <p className="text-xs text-slate-500">Calculate claims & liabilities</p>
          </div>
        </Link>

        <Link
          to="/compare"
          className="bg-white p-4 rounded-2xl border border-slate-200 hover:border-[#087F70] shadow-sm hover:shadow-md transition group flex items-center gap-3"
        >
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition">
            <GitCompare className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">Compare Documents</p>
            <p className="text-xs text-slate-500">Side-by-side contract matrix</p>
          </div>
        </Link>

        <Link
          to="/negotiation"
          className="bg-white p-4 rounded-2xl border border-slate-200 hover:border-[#087F70] shadow-sm hover:shadow-md transition group flex items-center gap-3"
        >
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition">
            <MessageSquareCode className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">Negotiation Studio</p>
            <p className="text-xs text-slate-500">Generate clause fixes & emails</p>
          </div>
        </Link>

        <Link
          to="/assistant"
          className="bg-white p-4 rounded-2xl border border-slate-200 hover:border-[#087F70] shadow-sm hover:shadow-md transition group flex items-center gap-3"
        >
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center group-hover:bg-purple-600 group-hover:text-white transition">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">AI Assistant RAG</p>
            <p className="text-xs text-slate-500">Query contract clauses</p>
          </div>
        </Link>
      </div>

      {/* Main Content Grid: Recent Documents & Risk Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Audited Documents */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900">Recent Audited Documents</h2>
            <Link to="/audit" className="text-xs font-semibold text-[#087F70] hover:underline flex items-center gap-1">
              View All <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {stats?.recent_documents?.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-sm">No documents uploaded yet.</div>
            ) : (
              stats?.recent_documents?.map((doc: any) => (
                <div key={doc.id} className="py-3.5 flex items-center justify-between hover:bg-slate-50/80 px-3 rounded-xl transition">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <Link to={`/audit/${doc.id}`} className="text-sm font-semibold text-slate-900 hover:text-[#087F70] transition">
                        {doc.title}
                      </Link>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[11px] text-slate-500 uppercase font-medium">{doc.document_type.replace('_', ' ')}</span>
                        <span className="text-slate-300">•</span>
                        <span className="text-[11px] text-slate-500">Exposure: ₹{doc.estimated_exposure?.toLocaleString('en-IN')}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        doc.fairness_score >= 70 ? 'bg-emerald-50 text-[#087F70]' : doc.fairness_score >= 50 ? 'bg-amber-50 text-[#D9A13D]' : 'bg-red-50 text-[#DC6157]'
                      }`}>
                        Fairness: {doc.fairness_score}/100
                      </span>
                    </div>
                    <Link
                      to={`/audit/${doc.id}`}
                      className="p-2 text-slate-400 hover:text-[#087F70] hover:bg-emerald-50 rounded-lg transition"
                    >
                      <ArrowUpRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Risk Distribution & Deadlines */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <h2 className="text-base font-bold text-slate-900 mb-4">Risk Severity Breakdown</h2>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={riskData}>
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                    {riskData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900">Upcoming Deadlines</h2>
              <Link to="/deadlines" className="text-xs font-semibold text-[#087F70] hover:underline">
                View All
              </Link>
            </div>
            <div className="space-y-3">
              {stats?.recent_deadlines?.length === 0 ? (
                <p className="text-xs text-slate-400">No active deadlines.</p>
              ) : (
                stats?.recent_deadlines?.map((dl: any) => (
                  <div key={dl.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-start justify-between">
                    <div>
                      <p className="text-xs font-semibold text-slate-900">{dl.title}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{dl.document_title}</p>
                      <span className="inline-block mt-2 px-2 py-0.5 bg-amber-50 text-amber-700 rounded text-[10px] font-bold">
                        Due: {dl.due_date}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
