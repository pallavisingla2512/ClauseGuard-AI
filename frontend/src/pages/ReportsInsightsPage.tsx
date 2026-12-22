import React, { useState, useEffect } from 'react';
import { Download } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function ReportsInsightsPage() {
  const [documents, setDocuments] = useState<any[]>([]);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    fetch('/api/documents')
      .then(res => res.json())
      .then(data => setDocuments(data))
      .catch(err => console.error(err));
  }, []);

  const handleExport = async (doc: any) => {
    setDownloadingId(doc.id);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/documents/${doc.id}/report`);
      if (!res.ok) {
        throw new Error('Failed to generate PDF report');
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const safeName = (doc.title || 'audit-report').replace(/[^a-zA-Z0-9._-]/g, '_');
      a.download = `${safeName}_audit_report.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      confetti({ particleCount: 70, spread: 70, origin: { y: 0.7 } });
    } catch (err) {
      console.error(err);
      setErrorMsg('Could not download PDF report. Please make sure the backend is running.');
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="bg-gradient-to-r from-[#101F35] to-[#1c3558] rounded-2xl p-6 text-white shadow-xl flex items-center justify-between">
        <div>
          <span className="px-2.5 py-0.5 bg-[#087F70] text-white rounded-full text-xs font-semibold uppercase">
            Executive Summary
          </span>
          <h1 className="text-2xl font-bold mt-1">Audit Reports & Insights</h1>
          <p className="text-sm text-slate-300 mt-1">
            Export comprehensive PDF audit reports, risk findings, fairness score breakdown, and financial exposure assessments.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900">Available Audit Reports</h2>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
            {errorMsg}
          </div>
        )}

        <div className="divide-y divide-slate-100">
          {documents.length === 0 ? (
            <div className="text-center py-8 text-xs text-slate-400">No audited documents available yet.</div>
          ) : (
            documents.map((doc: any) => (
              <div key={doc.id} className="py-4 flex items-center justify-between hover:bg-slate-50 px-4 rounded-xl transition">
                <div>
                  <p className="text-sm font-bold text-slate-900">{doc.title}</p>
                  <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-500">
                    <span>Score: {doc.fairness_score}/100</span>
                    <span>•</span>
                    <span>Exposure: ₹{(doc.estimated_exposure || 0).toLocaleString('en-IN')}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => handleExport(doc)}
                    disabled={downloadingId === doc.id}
                    className="px-4 py-2 bg-[#087F70] hover:bg-[#076b5e] text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-sm transition disabled:opacity-50"
                  >
                    <Download className="w-4 h-4" />
                    {downloadingId === doc.id ? 'Generating PDF...' : 'Download PDF Report'}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
