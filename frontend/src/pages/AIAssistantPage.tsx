import React, { useState, useEffect } from 'react';
import { Bot, Send, Sparkles, FileText, User } from 'lucide-react';

export default function AIAssistantPage() {
  const [documents, setDocuments] = useState<any[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string>('');
  const [mode, setMode] = useState<'rag' | 'agent'>('rag');
  const [messages, setMessages] = useState<any[]>([
    {
      role: 'assistant',
      content:
        'Hello! I am your ClauseGuard AI assistant. In RAG Mode, I answer strictly from your uploaded documents. Switch to Agent Mode anytime for general policy advice, checklists, and recommendations!'
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch('/api/documents')
      .then(res => res.json())
      .then(data => setDocuments(data))
      .catch(err => console.error(err));
  }, []);

  const sendQuery = async (queryText: string) => {
    if (!queryText.trim() || loading) return;

    const userMsg = queryText.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setLoading(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          document_id: selectedDocId || undefined,
          query: userMsg,
          mode,
          history: messages
        })
      });
      const data = await res.json();
      setMessages(prev => [...prev, { role: 'assistant', content: data.answer, citations: data.citations }]);
    } catch (error) {
      console.error(error);
      setMessages(prev => [...prev, { role: 'assistant', content: 'I encountered an error responding to your query.' }]);
    } finally {
      setLoading(false);
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendQuery(input);
  };

  const agentQuickPrompts = [
    'Suggest the best features to look for in a health insurance policy',
    'What things should I check before signing a rental or job contract?',
    'How do I choose between two smartphones or HR leave policies?'
  ];

  return (
    <div className="max-w-5xl mx-auto h-[calc(100vh-120px)] flex flex-col bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="p-4 bg-[#101F35] text-white flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-white transition ${
            mode === 'agent' ? 'bg-indigo-600' : 'bg-[#087F70]'
          }`}>
            {mode === 'agent' ? <Sparkles className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
          </div>
          <div>
            <h1 className="text-sm font-bold">
              {mode === 'agent'
                ? 'ClauseGuard AI Agent (General Advisor)'
                : 'ClauseGuard AI Assistant (RAG Grounded)'}
            </h1>
            <p className="text-[11px] text-slate-300">
              {mode === 'agent'
                ? 'Ask general questions, best policy recommendations, and buying checklists'
                : 'Ask document-specific questions with verifiable citations'}
            </p>
          </div>
        </div>

        {/* RAG vs Agent Mode Toggle */}
        <div className="flex items-center gap-1 bg-slate-800/90 p-1 rounded-xl border border-slate-700">
          <button
            type="button"
            onClick={() => setMode('rag')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
              mode === 'rag'
                ? 'bg-[#087F70] text-white shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            RAG Docs
          </button>
          <button
            type="button"
            onClick={() => setMode('agent')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
              mode === 'agent'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Agent Mode
          </button>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={selectedDocId}
            onChange={(e) => setSelectedDocId(e.target.value)}
            className="bg-slate-800 text-white text-xs px-3 py-1.5 rounded-lg border border-slate-700 focus:outline-none max-w-[200px]"
          >
            <option value="">All Documents Corpus</option>
            {documents.map((d: any) => (
              <option key={d.id} value={d.id}>{d.title}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Quick Prompts Bar for Agent Mode */}
      {mode === 'agent' && (
        <div className="px-4 py-2.5 bg-indigo-50/70 border-b border-indigo-100 flex flex-wrap items-center gap-2 shrink-0">
          <span className="text-[11px] font-bold text-indigo-700 uppercase tracking-wider">Try asking:</span>
          {agentQuickPrompts.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => sendQuery(q)}
              disabled={loading}
              className="px-2.5 py-1 bg-white hover:bg-indigo-600 hover:text-white text-indigo-700 border border-indigo-200 rounded-lg text-[11px] font-medium transition"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 p-6 overflow-y-auto space-y-4 bg-slate-50/50">
        {messages.map((m, idx) => (
          <div key={idx} className={`flex items-start gap-3 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
              m.role === 'user' ? 'bg-[#101F35] text-white' : mode === 'agent' ? 'bg-indigo-600 text-white' : 'bg-[#087F70] text-white'
            }`}>
              {m.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
            </div>
            <div className={`max-w-xl p-4 rounded-2xl text-xs leading-relaxed ${
              m.role === 'user' ? 'bg-[#101F35] text-white rounded-tr-none' : 'bg-white text-slate-800 border border-slate-200 shadow-sm rounded-tl-none'
            }`}>
              <p className="whitespace-pre-wrap">{m.content}</p>
              {m.citations && m.citations.length > 0 && (
                <div className="mt-3 pt-2 border-t border-slate-100 flex items-center gap-2 text-[10px] text-slate-400">
                  <span className="font-semibold">Source:</span>
                  {m.citations.map((c: string, i: number) => (
                    <span key={i} className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded font-mono">{c}</span>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-3">
            <div className={`w-8 h-8 rounded-full text-white flex items-center justify-center ${
              mode === 'agent' ? 'bg-indigo-600' : 'bg-[#087F70]'
            }`}>
              <Bot className="w-4 h-4" />
            </div>
            <div className="p-4 bg-white border border-slate-200 rounded-2xl text-xs text-slate-500 animate-pulse">
              {mode === 'agent'
                ? 'Thinking as your AI advisor and preparing recommendations...'
                : 'Analyzing document chunks and generating citation response...'}
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <form onSubmit={handleSend} className="p-4 bg-white border-t border-slate-200 flex items-center gap-3 shrink-0">
        <input
          type="text"
          placeholder={
            mode === 'agent'
              ? 'Ask anything — best health policy, what to check before buying, financial or contract advice...'
              : 'Ask what happens in a specific scenario, cancellation options, or hidden fees...'
          }
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="flex-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#087F70]/20 focus:border-[#087F70]"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className={`px-5 py-3 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-sm transition disabled:opacity-50 ${
            mode === 'agent'
              ? 'bg-indigo-600 hover:bg-indigo-700'
              : 'bg-[#087F70] hover:bg-[#076b5e]'
          }`}
        >
          <Send className="w-4 h-4" /> Send
        </button>
      </form>
    </div>
  );
}
