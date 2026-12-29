import React from 'react';
import { Settings, ShieldCheck, Key, Globe, Bell } from 'lucide-react';

export default function SettingsPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="bg-gradient-to-r from-[#101F35] to-[#1c3558] rounded-2xl p-6 text-white shadow-xl flex items-center justify-between">
        <div>
          <span className="px-2.5 py-0.5 bg-[#087F70] text-white rounded-full text-xs font-semibold uppercase">
            Preferences & Security
          </span>
          <h1 className="text-2xl font-bold mt-1">ClauseGuard Settings</h1>
          <p className="text-sm text-slate-300 mt-1">
            Manage your AI model configuration, security keys, notification preferences, and language settings.
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
        <div>
          <h2 className="text-base font-bold text-slate-900 mb-2">Gemini AI Engine Configuration</h2>
          <p className="text-xs text-slate-600 mb-4">
            ClauseGuard AI uses Google Gemini 3.5 Flash-Lite for document intelligence and RAG embeddings.
          </p>
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Key className="w-5 h-5 text-[#087F70]" />
              <div>
                <p className="text-xs font-bold text-slate-900">GEMINI_API_KEY Status</p>
                <p className="text-[11px] text-emerald-600 font-medium">Configured & Active via Runtime Secrets</p>
              </div>
            </div>
            <span className="px-3 py-1 bg-emerald-50 text-[#087F70] rounded-full text-xs font-bold">
              Connected
            </span>
          </div>
        </div>

        <div className="border-t border-slate-200 pt-6">
          <h2 className="text-base font-bold text-slate-900 mb-2">Notification & Watchdog Settings</h2>
          <div className="space-y-3">
            <label className="flex items-center gap-3 text-xs text-slate-700 cursor-pointer">
              <input type="checkbox" defaultChecked className="rounded text-[#087F70]" />
              Enable automated deadline checks (30, 15, 7, 1 days before expiry)
            </label>
            <label className="flex items-center gap-3 text-xs text-slate-700 cursor-pointer">
              <input type="checkbox" defaultChecked className="rounded text-[#087F70]" />
              Email and in-app notifications for high-risk financial trap detections
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
