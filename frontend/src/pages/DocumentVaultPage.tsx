import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Trash2, ArrowUpRight, Download } from 'lucide-react';

export default function DocumentVaultPage() {
  const navigate = useNavigate();
  const [documents, setDocuments] = useState<any[]>([]);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/documents')
      .then(res => res.json())
      .then(data => setDocuments(data))
      .catch(err => console.error(err));
  }, []);

  const deleteDoc = async (id: string) => {
    if (!confirm('Are you sure you want to delete this document from the library?')) return;
    await fetch(`/api/documents/${id}`, { method: 'DELETE' });
    setDocuments(documents.filter(d => d.id !== id));
  };

  const downloadDoc = async (doc: any) => {
    setDownloadingId(doc.id);
    try {
      const res = await fetch(`/api/documents/${doc.id}/file`);
      if (!res.ok) throw new Error('Failed to download document');
      const blob = await res.blob();
      const disposition = res.headers.get('Content-Disposition') || '';
      const match = disposition.match(/filename="([^"]+)"/);
      let fileName = match?.[1] || doc.file_name || `${doc.title || 'document'}.pdf`;
      if (!fileName.toLowerCase().endsWith('.pdf')) {
        fileName = fileName.replace(/\.[^/.]+$/, '') + '.pdf';
      }

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      alert('Could not download the uploaded document.');
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="bg-gradient-to-r from-[#101F35] to-[#1c3558] rounded-2xl p-6 text-white shadow-xl flex items-center justify-between">
        <div>
          <span className="px-2.5 py-0.5 bg-[#087F70] text-white rounded-full text-xs font-semibold uppercase">
            Secure Storage
          </span>
          <h1 className="text-2xl font-bold mt-1">Signed Document Library</h1>
          <p className="text-sm text-slate-300 mt-1">
            Securely manage, review, download, and archive your audited contracts, policies, and agreements.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900">All Stored Documents</h2>

        <div className="divide-y divide-slate-100">
          {documents.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-sm">No documents in library.</div>
          ) : (
            documents.map((doc: any) => (
              <div key={doc.id} className="py-4 flex items-center justify-between hover:bg-slate-50 px-4 rounded-xl transition">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <button
                      onClick={() => navigate(`/audit/${doc.id}`)}
                      className="text-sm font-bold text-slate-900 hover:text-[#087F70] text-left"
                    >
                      {doc.title}
                    </button>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-xs text-slate-500 uppercase">{doc.document_type}</span>
                      <span className="text-slate-300">•</span>
                      <span className="text-xs text-slate-500">Fairness: {doc.fairness_score}/100</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => downloadDoc(doc)}
                    disabled={downloadingId === doc.id}
                    className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-xl text-xs font-semibold hover:bg-slate-200 transition flex items-center gap-1 disabled:opacity-50"
                    title="Download uploaded document"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {downloadingId === doc.id ? 'Downloading...' : 'Download'}
                  </button>
                  <button
                    onClick={() => navigate(`/audit/${doc.id}`)}
                    className="px-3 py-1.5 bg-emerald-50 text-[#087F70] rounded-xl text-xs font-semibold hover:bg-[#087F70] hover:text-white transition flex items-center gap-1"
                  >
                    View Audit <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => deleteDoc(doc.id)}
                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition"
                    title="Delete document"
                  >
                    <Trash2 className="w-4 h-4" />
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
