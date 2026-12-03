import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Bot,
  Briefcase,
  Compass,
  FolderGit2,
  Languages,
  LayoutDashboard,
  Menu,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
  UserCircle2,
  X,
} from 'lucide-react';
import { useCareer } from '../context/CareerContext.tsx';
import { IS_PREVIEW_BUILD } from '../services/aiService.ts';
import { FloatingCareerAgent } from './FloatingCareerAgent.tsx';
import { useToast } from './ToastProvider.tsx';

interface NavItem {
  to: string;
  label: string;
  matchPrefixes?: string[];
  icon: React.ComponentType<{ className?: string }>;
}

const PRIMARY_NAV: NavItem[] = [
  { to: '/', label: 'Overview', icon: LayoutDashboard },
  { to: '/discover', label: 'Discover', icon: Compass },
  { to: '/learn', label: 'Learn', matchPrefixes: ['/roadmap'], icon: BookOpen },
  { to: '/build', label: 'Build', matchPrefixes: ['/portfolio'], icon: FolderGit2 },
  {
    to: '/opportunities',
    label: 'Opportunities',
    matchPrefixes: ['/jobs', '/interview'],
    icon: Briefcase,
  },
  { to: '/profile', label: 'Profile', matchPrefixes: ['/identity'], icon: UserCircle2 },
];

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Overview Dashboard',
  '/discover': 'Discover & Career Simulator',
  '/learn': 'Learn, Skill Gaps & Roadmap',
  '/roadmap': 'Learn, Skill Gaps & Roadmap',
  '/build': 'Build & Portfolio Studio',
  '/portfolio': 'Public Portfolio Showcase',
  '/opportunities': 'Opportunities, Jobs & Mock Interviews',
  '/jobs': 'Opportunities, Jobs & Mock Interviews',
  '/interview': 'AI Mock Interview Studio',
  '/profile': 'Profile, Resume & ATS Studio',
  '/identity': 'Profile, Resume & ATS Studio',
  '/agent': 'AI Career Mentor',
  '/translate': 'Live Speech Translation',
};

export function Layout({ children }: { children: React.ReactNode }) {
  const { mode, theme, toggleTheme, workspace, hasPersonalProfile, switchMode, resetDemoData } =
    useCareer();
  const { showToast } = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const pageTitle = ROUTE_TITLES[location.pathname] ?? 'CareerOS';

  const isNavItemActive = (item: NavItem) => {
    if (item.to === '/') return location.pathname === '/';
    if (location.pathname === item.to) return true;
    return Boolean(item.matchPrefixes?.some((prefix) => location.pathname.startsWith(prefix)));
  };

  const handleConfirmReset = () => {
    resetDemoData();
    setConfirmResetOpen(false);
    showToast('Demo workspace reset to defaults.');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Navy Sidebar */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-slate-950 text-slate-100 border-r border-slate-900">
        <div className="flex h-16 items-center justify-between px-6 border-b border-slate-800/80">
          <NavLink
            to="/"
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap"
          >
            CareerOS
          </NavLink>
          {IS_PREVIEW_BUILD && (
            <span className="rounded bg-amber-500/20 border border-amber-400/40 px-1.5 py-0.5 text-[10px] font-medium text-amber-200">
              Preview
            </span>
          )}
        </div>

        <nav aria-label="CareerOS Primary Navigation" className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const active = isNavItemActive(item);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={`flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                  active
                    ? 'bg-blue-700 text-white shadow-2xs'
                    : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}

          <div className="pt-5 mt-5 border-t border-slate-800/80 space-y-1">
            <NavLink
              to="/agent"
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                  isActive
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                }`
              }
            >
              <Bot className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">AI Career Agent</span>
            </NavLink>
            <NavLink
              to="/translate"
              className={({ isActive }) =>
                `flex items-center justify-between gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                  isActive
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                }`
              }
            >
              <span className="flex items-center gap-3 min-w-0">
                <Languages className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">Live translation</span>
              </span>
              {IS_PREVIEW_BUILD && (
                <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
                  Server
                </span>
              )}
            </NavLink>
          </div>
        </nav>

        <div className="border-t border-slate-800/80 p-4">
          <button
            type="button"
            onClick={() => navigate('/profile?tab=account')}
            className="w-full flex items-center gap-3 rounded-lg border border-slate-800 bg-slate-900/90 px-3 py-2.5 text-left hover:bg-slate-900 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-blue-700 text-xs font-semibold text-white">
              {(workspace.profile.name || 'S').slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">
                {workspace.profile.name || 'Student Profile'}
              </p>
              <p className="truncate text-xs text-slate-400">
                {mode === 'demo' ? 'Sample demo mode' : 'Personal profile'}
              </p>
            </div>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-slate-950 text-slate-100 border-r border-slate-800">
            <div className="flex h-14 items-center justify-between px-4 border-b border-slate-800">
              <span className="font-display text-lg font-bold text-white">CareerOS</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-2 text-slate-300 hover:bg-slate-900"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <nav aria-label="Mobile Navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {PRIMARY_NAV.map((item) => {
                const Icon = item.icon;
                const active = isNavItemActive(item);
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-blue-700 text-white'
                        : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
              <div className="pt-4 mt-4 border-t border-slate-800 space-y-1">
                <NavLink
                  to="/agent"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-900 hover:text-white"
                >
                  <Bot className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>AI Career Agent</span>
                </NavLink>
                <NavLink
                  to="/translate"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-900 hover:text-white"
                >
                  <span className="flex items-center gap-3">
                    <Languages className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Live translation</span>
                  </span>
                  {IS_PREVIEW_BUILD && (
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-400">
                      Server
                    </span>
                  )}
                </NavLink>
              </div>
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 backdrop-blur px-4 sm:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-400">CareerOS</span>
              <span className="hidden sm:inline text-slate-300" aria-hidden="true">/</span>
              <h1 className="font-display text-base sm:text-lg font-semibold text-slate-900 truncate">
                {pageTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            {mode === 'demo' ? (
              <div className="flex items-center gap-2">
                {confirmResetOpen ? (
                  <div className="hidden sm:flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2 py-1">
                    <span className="text-[11px] font-medium text-amber-900">Reset demo?</span>
                    <button
                      type="button"
                      onClick={handleConfirmReset}
                      className="rounded bg-amber-700 px-2 py-0.5 text-[11px] font-medium text-white hover:bg-amber-800"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmResetOpen(false)}
                      className="rounded px-1.5 py-0.5 text-[11px] font-medium text-slate-700 hover:bg-white"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmResetOpen(true)}
                    title="Reset demo workspace"
                    className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Reset demo
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (hasPersonalProfile) {
                      switchMode('personal');
                      showToast('Switched to your personal profile.');
                    } else {
                      navigate('/profile?tab=account');
                    }
                  }}
                  className="rounded-lg bg-blue-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
                >
                  {hasPersonalProfile ? 'Switch to my profile' : 'Create my profile'}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  switchMode('demo');
                  showToast('Switched to sample demo workspace.', { tone: 'info' });
                }}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                Explore demo
              </button>
            )}
          </div>
        </header>

        {IS_PREVIEW_BUILD && (
          <div className="no-print border-b border-amber-200 bg-amber-50 px-4 sm:px-8 py-2 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-amber-700 shrink-0" aria-hidden="true" />
              <span>
                <strong className="font-semibold">Preview build:</strong> Offline single-file mode. Generated AI cards show sample output; live Gemini and speech translation require the full server app.
              </span>
            </span>
          </div>
        )}

        {mode === 'demo' && (
          <div className="no-print border-b border-blue-100 bg-blue-50/70 px-4 sm:px-8 py-2 text-xs text-slate-800 flex flex-wrap items-center justify-between gap-2">
            <span>
              Viewing <strong className="font-semibold text-slate-950">Sample demo profile</strong> ({workspace.profile.name} · {workspace.profile.degreeBranch}). Changes stay separate from your personal profile.
            </span>
            <button
              type="button"
              onClick={() => navigate('/profile?tab=account')}
              className="font-medium text-blue-800 underline underline-offset-2 hover:text-blue-950 whitespace-nowrap"
            >
              Manage profile mode
            </button>
          </div>
        )}

        <main className="flex-1 px-4 sm:px-8 py-6 sm:py-8 pb-28 lg:pb-14">
          <div className="mx-auto max-w-[1180px]">{children}</div>
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur px-1 py-1.5 grid grid-cols-6 gap-0.5"
      >
        {PRIMARY_NAV.map((item) => {
          const Icon = item.icon;
          const active = isNavItemActive(item);
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={`flex flex-col items-center justify-center rounded-lg py-1.5 px-1 text-[10px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 ${
                active ? 'text-blue-700 bg-blue-50' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="h-4 w-4 mb-0.5 shrink-0" aria-hidden="true" />
              <span className="truncate max-w-full">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {location.pathname !== '/agent' && <FloatingCareerAgent />}
    </div>
  );
}
