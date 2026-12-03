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
  RotateCcw,
  UserCircle2,
  X,
} from 'lucide-react';
import { useCareer } from '../context/CareerContext.tsx';
import { FloatingCareerAgent } from './FloatingCareerAgent.tsx';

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
  const { mode, workspace, hasPersonalProfile, switchMode, resetDemoData } = useCareer();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const pageTitle = ROUTE_TITLES[location.pathname] ?? 'CareerOS';

  const isNavItemActive = (item: NavItem) => {
    if (item.to === '/') return location.pathname === '/';
    if (location.pathname === item.to) return true;
    return Boolean(item.matchPrefixes?.some((prefix) => location.pathname.startsWith(prefix)));
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Desktop Navy Sidebar */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-slate-950 text-slate-100 border-r border-slate-900">
        <div className="flex h-16 items-center px-6 border-b border-slate-800/80">
          <NavLink
            to="/"
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap"
          >
            CareerOS
          </NavLink>
        </div>

        <nav aria-label="CareerOS Primary Navigation" className="flex-1 overflow-y-auto px-3 py-5 space-y-1">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const active = isNavItemActive(item);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={`flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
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
                `flex items-center gap-3 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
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
                `flex items-center gap-3 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-300 hover:bg-slate-900 hover:text-white'
                }`
              }
            >
              <Languages className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Live Translation</span>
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
                {mode === 'demo' ? 'Sample Demo Mode' : 'Personal Profile'}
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
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-900 hover:text-white"
                >
                  <Languages className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Live Translation</span>
                </NavLink>
              </div>
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 backdrop-blur px-4 sm:px-8">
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

          <div className="flex items-center gap-3 shrink-0">
            {mode === 'demo' ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={resetDemoData}
                  title="Reset Demo Workspace"
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset Demo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (hasPersonalProfile) {
                      switchMode('personal');
                    } else {
                      navigate('/profile?tab=account');
                    }
                  }}
                  className="rounded-lg bg-blue-700 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
                >
                  {hasPersonalProfile ? 'Switch to My Profile' : 'Create My Profile'}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => switchMode('demo')}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                Explore Demo
              </button>
            )}
          </div>
        </header>

        {mode === 'demo' && (
          <div className="no-print border-b border-blue-100 bg-blue-50/70 px-4 sm:px-8 py-2 text-xs text-slate-800 flex flex-wrap items-center justify-between gap-2">
            <span>
              Viewing <strong className="font-semibold text-slate-950">Sample Demo Profile</strong> ({workspace.profile.name} · {workspace.profile.degreeBranch}). Changes stay separate from your personal profile.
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

        <main className="flex-1 px-4 sm:px-8 py-6 sm:py-8 pb-24">
          <div className="mx-auto max-w-[1180px]">{children}</div>
        </main>
      </div>

      {location.pathname !== '/agent' && <FloatingCareerAgent />}
    </div>
  );
}
