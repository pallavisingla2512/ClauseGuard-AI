import React, { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  FileSearch,
  Calculator,
  GitCompare,
  MessageSquareCode,
  Bot,
  FolderLock,
  Clock,
  BarChart3,
  Settings,
  Bell,
  Search,
  ShieldCheck,
  Globe,
  ChevronDown,
  Menu,
  X,
  AlertTriangle
} from 'lucide-react';

export default function DashboardLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [lang, setLang] = useState('en');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetch('/api/notifications')
      .then(res => res.json())
      .then(data => setNotifications(data))
      .catch(err => console.error(err));
  }, []);

  const navItems = [
    { label: 'Audit Document', path: '/', icon: FileSearch },
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { label: 'Financial Simulator', path: '/simulator', icon: Calculator },
    { label: 'Compare Documents', path: '/compare', icon: GitCompare },
    { label: 'Negotiation Studio', path: '/negotiation', icon: MessageSquareCode },
    { label: 'AI Assistant', path: '/assistant', icon: Bot },
    { label: 'Document Library', path: '/vault', icon: FolderLock },
    { label: 'Reports & Insights', path: '/reports', icon: BarChart3 },
    { label: 'Settings', path: '/settings', icon: Settings },
  ];

  const unreadCount = notifications.filter((n: any) => !n.read).length;

  return (
    <div className="flex h-screen bg-[#F3F6FA] text-slate-800 font-sans overflow-hidden">
      {/* Sidebar - Dark Navy #101F35 */}
      <aside className={`w-64 bg-[#101F35] text-slate-200 flex flex-col transition-all duration-300 z-30 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0 md:w-20'}`}>
        <div className="h-16 flex items-center px-6 border-b border-slate-800 bg-[#0b1526]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#087F70] flex items-center justify-center text-white shadow-lg">
              <ShieldCheck className="w-6 h-6" />
            </div>
            {sidebarOpen && (
              <div>
                <h1 className="font-bold text-lg tracking-tight text-white">ClauseGuard <span className="text-[#087F70]">AI</span></h1>
                <p className="text-xs text-slate-400">Understand & Protect</p>
              </div>
            )}
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item.path === '/'
              ? (location.pathname === '/' || location.pathname.startsWith('/audit'))
              : location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? 'bg-[#087F70] text-white shadow-md'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                }`}
                title={!sidebarOpen ? item.label : undefined}
              >
                <Icon className={`w-5 h-5 shrink-0 ${active ? 'text-white' : 'text-slate-400'}`} />
                {sidebarOpen && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 bg-[#0b1526]">
          {sidebarOpen ? (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-[#087F70] text-white flex items-center justify-center font-bold text-xs">
                  FB
                </div>
                <div className="truncate">
                  <p className="text-xs font-semibold text-white truncate">Future Builders</p>
                  <p className="text-[10px] text-slate-400 truncate">Enterprise Auditor</p>
                </div>
              </div>
              <button
                onClick={() => setSidebarOpen(false)}
                className="text-slate-400 hover:text-white text-xs hidden md:block"
              >
                ◀
              </button>
            </div>
          ) : (
            <button
              onClick={() => setSidebarOpen(true)}
              className="w-full text-center text-slate-400 hover:text-white text-xs"
            >
              ▶
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 z-20 shrink-0">
          <div className="flex items-center gap-4 flex-1 max-w-xl">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="text-slate-600 hover:text-slate-900 md:hidden"
            >
              <Menu className="w-6 h-6" />
            </button>
            <div className="relative w-full max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search clauses, policies, terms, risks..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && searchQuery.trim()) {
                    navigate(`/assistant?q=${encodeURIComponent(searchQuery)}`);
                  }
                }}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#087F70]/20 focus:border-[#087F70]"
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Language Selector */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700">
              <Globe className="w-3.5 h-3.5 text-slate-500" />
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                className="bg-transparent focus:outline-none cursor-pointer"
              >
                <option value="en">English</option>
                <option value="hi">हिंदी (Hindi)</option>
                <option value="te">తెలుగు (Telugu)</option>
              </select>
            </div>

            {/* Notifications Bell */}
            <div className="relative">
              <button
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white rounded-full text-[10px] flex items-center justify-center font-bold">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-xl py-2 z-50">
                  <div className="px-4 py-2 border-b border-slate-100 flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Notifications</h3>
                    <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-medium">{unreadCount} New</span>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                    {notifications.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-400">No notifications</div>
                    ) : (
                      notifications.map((n: any) => (
                        <div key={n.id} className={`p-3 hover:bg-slate-50 transition ${!n.read ? 'bg-slate-50/80' : ''}`}>
                          <div className="flex items-start gap-2">
                            {n.type === 'warning' ? (
                              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                            ) : (
                              <Bell className="w-4 h-4 text-[#087F70] shrink-0 mt-0.5" />
                            )}
                            <div>
                              <p className="text-xs font-semibold text-slate-800">{n.title}</p>
                              <p className="text-[11px] text-slate-600 mt-0.5">{n.message}</p>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="hidden sm:flex items-center gap-2 pl-4 border-l border-slate-200">
              <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-[#087F70] border border-emerald-200">
                AI Active (Gemini)
              </span>
            </div>
          </div>
        </header>

        {/* Viewport Content */}
        <main className="flex-1 overflow-y-auto bg-[#F3F6FA] p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
