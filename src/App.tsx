import React, { useState } from 'react';
import {
  BarChart3,
  CalendarCheck,
  Compass,
  LayoutDashboard,
  Moon,
  Settings,
  Sparkles,
  Sun,
  Target,
  X,
} from 'lucide-react';
import { LifeOSProvider, useLifeOS } from './context/LifeOSContext';
import { HomeView } from './views/HomeView';
import { LifeGoalsView } from './views/LifeGoalsView';
import { DailyLogView } from './views/DailyLogView';
import { AnalyticsView } from './views/AnalyticsView';
import { AIAdvisorView } from './views/AIAdvisorView';
import { SettingsView } from './views/SettingsView';
import {
  AppErrorBoundary,
  OfflineIndicator,
  PWAInstallButton,
} from './components/SystemShellControls';

type MainTab = 'home' | 'goals' | 'daily' | 'analytics' | 'advisor' | 'settings';

const NAV_ITEMS: Array<{
  id: Exclude<MainTab, 'settings'>;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'home', label: 'Home', mobileLabel: 'Home', icon: LayoutDashboard },
  { id: 'goals', label: 'Life Goals', mobileLabel: 'Goals', icon: Target },
  { id: 'daily', label: 'Daily Log', mobileLabel: 'Daily', icon: CalendarCheck },
  { id: 'analytics', label: 'Analytics', mobileLabel: 'Analytics', icon: BarChart3 },
  { id: 'advisor', label: 'AI Advisor', mobileLabel: 'Advisor', icon: Sparkles },
];

const PERIOD_OPTIONS = [
  '2026-07',
  '2026-08',
  '2026-09',
  '2026-10',
  '2026-11',
  '2026-12',
  '2027-01',
];

const LifeOSShell: React.FC = () => {
  const {
    state,
    authUser,
    activeAlertsCount,
    toast,
    clearToast,
    setActivePeriod,
    toggleTheme,
  } = useLifeOS();

  const [activeTab, setActiveTab] = useState<MainTab>('home');
  const [subTab, setSubTab] = useState<string | undefined>(undefined);

  const handleNavigate = (tab: MainTab, targetSubTab?: string) => {
    setActiveTab(tab);
    setSubTab(targetSubTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 border-r border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0E1629] z-30">
        <div className="h-16 px-5 flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800/80">
          <div className="w-8 h-8 rounded-lg bg-slate-900 dark:bg-teal-500/15 border border-slate-800 dark:border-teal-500/30 flex items-center justify-center shrink-0">
            <Compass className="w-4 h-4 text-teal-400" />
          </div>
          <span className="font-display text-sm font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
            PERSONAL LIFE OS
          </span>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-teal-600/10 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="whitespace-nowrap">{item.label}</span>
                </span>
                {item.id === 'analytics' && activeAlertsCount > 0 && (
                  <span className="font-mono text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                    {activeAlertsCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-100 dark:border-slate-800/80 space-y-2">
          <button
            type="button"
            onClick={() => handleNavigate('settings')}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-teal-600/10 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60'
            }`}
          >
            <Settings className="w-4 h-4 shrink-0" />
            <div className="text-left min-w-0">
              <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                {state.profile.displayName}
              </p>
              <p className="text-[11px] text-slate-500 truncate">
                {authUser ? 'Cloud Sync Aktif' : 'Profil & Pengaturan'}
              </p>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Compact Top Bar (Mobile <= 52px to stay well under 15% sticky cap with bottom bar) */}
        <header className="sticky top-0 z-30 h-13 sm:h-14 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/90 dark:bg-[#0B1120]/90 backdrop-blur-md px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            <Compass className="w-4 h-4 text-teal-500 lg:hidden shrink-0" />
            <span className="font-display text-sm font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap lg:hidden">
              PERSONAL LIFE OS
            </span>
            <span className="hidden lg:inline text-xs text-slate-500 dark:text-slate-400 truncate">
              Your Life. Your Direction. Your Intelligence.
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <select
              aria-label="Pilih Periode Bulan"
              value={state.activePeriod}
              onChange={(e) => setActivePeriod(e.target.value)}
              className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-2.5 py-1.5 text-xs font-mono text-slate-800 dark:text-slate-200 cursor-pointer"
            >
              {PERIOD_OPTIONS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <div className="hidden sm:block">
              <PWAInstallButton compact />
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Ganti tema gelap atau terang"
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              {state.profile.theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => handleNavigate('settings')}
              aria-label="Profil dan Pengaturan"
              className={`lg:hidden min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border cursor-pointer ${
                activeTab === 'settings'
                  ? 'border-teal-500 text-teal-600 dark:text-teal-400'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Scrollable Workspace */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10">
          {activeTab === 'home' && <HomeView onNavigate={handleNavigate} />}
          {activeTab === 'goals' && <LifeGoalsView initialSubTab={subTab} />}
          {activeTab === 'daily' && <DailyLogView initialSubTab={subTab} />}
          {activeTab === 'analytics' && <AnalyticsView initialSubTab={subTab} />}
          {activeTab === 'advisor' && <AIAdvisorView />}
          {activeTab === 'settings' && <SettingsView />}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation Bar (5 Primary Sections, One-Handed Ergonomics) */}
      <nav
        aria-label="Navigasi Utama"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#0E1629]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-5 h-15 items-center">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  active
                    ? 'text-teal-600 dark:text-teal-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium tracking-tight leading-none whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Toast Feedback */}
      {toast && (
        <div className="fixed top-16 right-4 z-50 max-w-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg px-4 py-3 flex items-start gap-3">
          <p
            className={`text-xs font-medium leading-relaxed ${
              toast.type === 'error'
                ? 'text-rose-600 dark:text-rose-400'
                : toast.type === 'success'
                  ? 'text-teal-700 dark:text-teal-300'
                  : 'text-slate-700 dark:text-slate-200'
            }`}
          >
            {toast.message}
          </p>
          <button
            type="button"
            onClick={clearToast}
            className="text-slate-400 hover:text-slate-600 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
};

export default function App() {
  return (
    <AppErrorBoundary>
      <LifeOSProvider>
        <LifeOSShell />
      </LifeOSProvider>
    </AppErrorBoundary>
  );
}
