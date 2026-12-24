import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { UploadCloud, FileText, Sparkles, FileCheck, LayoutDashboard, ShieldAlert, X } from 'lucide-react';

export default function UploadAuditPage() {
  const navigate = useNavigate();
  const [documents, setDocuments] = useState<any[]>([]);
  const [pastedText, setPastedText] = useState('');
  const [title, setTitle] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [errorDialog, setErrorDialog] = useState<string | null>(null);
  const [validationStatus, setValidationStatus] = useState('');
  const [fileValidated, setFileValidated] = useState(false);

  useEffect(() => {
    fetch('/api/documents')
      .then(res => res.json())
      .then(data => setDocuments(data))
      .catch(err => console.error(err));
  }, []);

  const handleFileSelection = async (file: File | undefined, input: HTMLInputElement) => {
    setErrorMsg('');
    setValidationStatus('');
    setFileValidated(false);
    setSelectedFile(null);
    if (!file) return;

    const extension = file.name.toLowerCase().split('.').pop();
    if (extension !== 'pdf' && extension !== 'txt') {
      const msg = 'Unsupported file format. Please select a PDF or TXT health insurance policy or rental agreement.';
      setErrorMsg(msg);
      setErrorDialog(msg);
      input.value = '';
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      const msg = 'File is larger than the 25MB limit.';
      setErrorMsg(msg);
      setErrorDialog(msg);
      input.value = '';
      return;
    }

    setSelectedFile(file);
    setValidationStatus('Scanning document to verify Health Insurance Policy or Rental Agreement...');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const response = await fetch('/api/documents/validate', { method: 'POST', body: formData });
      const result = await response.json();
      if (!response.ok || result.is_supported !== true) {
        const msg =
          result.message ||
          result.error ||
          'This is not a valid health insurance policy or rental agreement. Only health insurance policies and rental agreements are allowed.';
        setSelectedFile(null);
        setTitle('');
        setValidationStatus('');
        setErrorMsg(msg);
        setErrorDialog(msg);
        input.value = '';
        return;
      }
      if (!title.trim()) {
        setTitle(file.name.replace(/\.[^/.]+$/, ''));
      }
      setFileValidated(true);
      setValidationStatus(result.message || 'Valid document detected. You can now run the AI audit.');
    } catch (error) {
      console.error(error);
      const msg = 'Could not verify this document. Please check that the backend is running and try again.';
      setSelectedFile(null);
      setValidationStatus('');
      setErrorMsg(msg);
      setErrorDialog(msg);
      input.value = '';
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile && !pastedText.trim() && !title.trim()) return;
    if (selectedFile && !fileValidated) {
      setErrorMsg('Please wait for document verification to finish before starting the audit.');
      return;
    }

    setUploading(true);
    setErrorMsg('');
    try {
      let res: Response;
      if (selectedFile) {
        const formData = new FormData();
        formData.append('file', selectedFile);
        if (title.trim()) formData.append('title', title.trim());
        if (pastedText.trim()) formData.append('pasted_text', pastedText.trim());
        res = await fetch('/api/documents/upload', {
          method: 'POST',
          body: formData,
        });
      } else {
        res = await fetch('/api/documents/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: title || 'Custom Document Audit', pasted_text: pastedText })
        });
      }
      const data = await res.json();
      if (data.id) {
        navigate(`/audit/${data.id}`);
      } else {
        const msg = data.error || 'Failed to analyze document.';
        setErrorMsg(msg);
        setErrorDialog(msg);
        setUploading(false);
      }
    } catch (error) {
      console.error(error);
      setErrorMsg('Error uploading document. Please ensure backend is running.');
      setUploading(false);
    }
  };

  const loadDemoDoc = (docId: string) => {
    navigate(`/audit/${docId}`);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Document Audit & Intelligence Workspace</h1>
          <p className="text-sm text-slate-600 mt-1">
            Upload a health insurance policy or rental agreement for AI-powered risk analysis, clause explanations, and practical guidance.
          </p>
        </div>
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 hover:border-[#087F70] text-slate-700 hover:text-[#087F70] rounded-xl text-xs font-semibold shadow-sm transition shrink-0"
        >
          <LayoutDashboard className="w-4 h-4" /> Go to Dashboard
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: Upload / Paste Form */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <h2 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
              <UploadCloud className="w-5 h-5 text-[#087F70]" />
              Upload Document
            </h2>

            {errorMsg && (
              <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleUpload} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Document Title / Name</label>
                <input
                  type="text"
                  placeholder="e.g. Acme Health Insurance 2026"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#087F70]/20 focus:border-[#087F70]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 uppercase mb-1">Document Text Content</label>
                <textarea
                  rows={8}
                  placeholder="Paste health insurance policy wording or rental agreement text here for AI analysis..."
                  value={pastedText}
                  onChange={(e) => setPastedText(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#087F70]/20 focus:border-[#087F70]"
                />
              </div>

              <div className="border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center hover:border-[#087F70] transition bg-slate-50/50">
                <UploadCloud className="w-10 h-10 text-slate-400 mx-auto mb-3" />
                <p className="text-sm font-semibold text-slate-800">Upload a PDF or TXT document</p>
                <p className="text-xs text-slate-500 mt-1">PDF and TXT files up to 25MB. Only health insurance and rental agreement content is accepted.</p>
                <input
                  type="file"
                  accept=".pdf,.txt"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    void handleFileSelection(f, e.target);
                  }}
                  id="file-upload"
                />
                <label
                  htmlFor="file-upload"
                  className="mt-4 inline-block px-4 py-2 bg-white border border-slate-300 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer shadow-sm"
                >
                  Browse Local Files
                </label>
                {selectedFile && (
                  <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-[#087F70] font-semibold">
                    <FileCheck className="w-4 h-4" />
                    <span>{selectedFile.name} ({Math.max(1, Math.round(selectedFile.size / 1024))} KB)</span>
                    <button
                      type="button"
                      onClick={() => setSelectedFile(null)}
                      className="ml-1 text-slate-500 hover:text-red-600 font-bold"
                    >
                      ✕
                    </button>
                  </div>
                )}
                {validationStatus && (
                  <p className={`mt-3 text-xs font-semibold ${fileValidated ? 'text-emerald-700' : 'text-indigo-600'}`}>
                    {fileValidated ? '✓ ' : '⏳ '}{validationStatus}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={uploading || (!!selectedFile && !fileValidated)}
                className="w-full py-3 bg-[#087F70] hover:bg-[#076b5e] text-white font-medium rounded-xl shadow-lg transition flex items-center justify-center gap-2 text-sm disabled:opacity-50"
              >
                {uploading ? (
                  <>Analyzing Document with Gemini AI...</>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" /> Run Deep AI Audit & Risk Analysis
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Right Col: All Uploaded Documents List */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 h-fit space-y-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#087F70]" />
            Your Document Library
          </h2>
          <p className="text-xs text-slate-500">Recently uploaded and audited contracts.</p>

          <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
            {documents.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400">No documents found.</div>
            ) : (
              documents.map((doc: any) => (
                <div key={doc.id} className="py-3 flex items-center justify-between hover:bg-slate-50 px-2 rounded-xl transition">
                  <div>
                    <button
                      onClick={() => navigate(`/audit/${doc.id}`)}
                      className="text-xs font-semibold text-slate-900 hover:text-[#087F70] text-left truncate max-w-[200px]"
                    >
                      {doc.title}
                    </button>
                    <p className="text-[10px] text-slate-500 mt-0.5">{doc.document_type}</p>
                  </div>
                  <button
                    onClick={() => navigate(`/audit/${doc.id}`)}
                    className="px-2.5 py-1 bg-emerald-50 text-[#087F70] rounded-lg text-xs font-semibold hover:bg-[#087F70] hover:text-white transition"
                  >
                    View
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Unsupported Document Dialog Box */}
      {errorDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl border border-red-200 shadow-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-red-50 text-[#DC6157] flex items-center justify-center shrink-0">
                  <ShieldAlert className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Invalid Document</h3>
                  <p className="text-xs text-slate-500">Upload Restricted</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setErrorDialog(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed bg-red-50/60 border border-red-100 rounded-xl p-3.5">
              {errorDialog}
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setErrorDialog(null)}
                className="px-5 py-2 bg-[#101F35] hover:bg-[#1c3558] text-white rounded-xl text-xs font-semibold transition"
              >
                OK, Got It
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
