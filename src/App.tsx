import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CalendarCheck,
  LayoutDashboard,
  Loader2,
  Moon,
  Plus,
  RefreshCw,
  Settings,
  Sparkles,
  Sun,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import { LifeOSProvider, useLifeOS } from './context/LifeOSContext';
import { HomeView } from './views/HomeView';
import { AuthGateView } from './components/AuthGateView';
import { QuickInputSheet } from './components/QuickInputSheet';
import { LiforaLogo } from './components/LiforaLogo';
import { formatPeriodLabel } from './components/UXHelpers';
import {
  AppErrorBoundary,
  OfflineIndicator,
  PWAInstallButton,
} from './components/SystemShellControls';
import { resolveSafeRedirectTab } from './engines/authPolicy';
import {
  hideNativeSplash,
  registerNativeLifecycleHandlers,
  syncNativeStatusBar,
} from './native/capacitorBridge';
import type { AppTab, QuickInputMode } from './types/navigation';

// Route-level code splitting for faster initial Android load
const DailyLogView = lazy(() =>
  import('./views/DailyLogView').then((m) => ({ default: m.DailyLogView }))
);
const ProgressView = lazy(() =>
  import('./views/ProgressView').then((m) => ({ default: m.ProgressView }))
);
const FinanceView = lazy(() =>
  import('./views/FinanceView').then((m) => ({ default: m.FinanceView }))
);
const AIAdvisorView = lazy(() =>
  import('./views/AIAdvisorView').then((m) => ({ default: m.AIAdvisorView }))
);
const SettingsView = lazy(() =>
  import('./views/SettingsView').then((m) => ({ default: m.SettingsView }))
);

const ONBOARDING_STORAGE_KEY = 'lifora_onboarding_dismissed_v1';
const LEGACY_ONBOARDING_KEY = 'lifeos_onboarding_dismissed_v1';

const NAV_ITEMS: Array<{
  id: Exclude<AppTab, 'pengaturan'>;
  label: string;
  mobileLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'beranda', label: 'Beranda', mobileLabel: 'Beranda', icon: LayoutDashboard },
  { id: 'aktivitas', label: 'Aktivitas', mobileLabel: 'Aktivitas', icon: CalendarCheck },
  { id: 'perkembangan', label: 'Perkembangan', mobileLabel: 'Progres', icon: TrendingUp },
  { id: 'keuangan', label: 'Keuangan', mobileLabel: 'Keuangan', icon: Wallet },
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

function readInitialOnboarding(): boolean {
  try {
    const current = localStorage.getItem(ONBOARDING_STORAGE_KEY);
    if (current === '1') return false;
    const legacy = localStorage.getItem(LEGACY_ONBOARDING_KEY);
    if (legacy === '1') {
      localStorage.setItem(ONBOARDING_STORAGE_KEY, '1');
      return false;
    }
    return true;
  } catch {
    return true;
  }
}

const ViewLoadingFallback: React.FC = () => (
  <div className="py-20 flex flex-col items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
    <Loader2 className="w-5 h-5 animate-spin text-teal-600 dark:text-teal-400" />
    <span>Memuat halaman LIFORA...</span>
  </div>
);

const AuthLoadingScreen: React.FC = () => (
  <div className="min-h-screen bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 flex flex-col items-center justify-center gap-3 p-6 text-center">
    <LiforaLogo size="lg" />
    <div className="space-y-1">
      <p className="font-display text-base font-bold tracking-[0.1em] text-slate-900 dark:text-white">
        LIFORA
      </p>
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Memeriksa sesi autentikasi Anda...
      </p>
    </div>
    <Loader2 className="w-4 h-4 animate-spin text-teal-600 dark:text-teal-400 mt-1" />
  </div>
);

const LiforaShell: React.FC<{ initialTab: AppTab }> = ({ initialTab }) => {
  const {
    state,
    authUser,
    syncStatus,
    pendingSync,
    syncError,
    syncNow,
    activeAlertsCount,
    toast,
    clearToast,
    setActivePeriod,
    toggleTheme,
  } = useLifeOS();

  const [activeTab, setActiveTab] = useState<AppTab>(initialTab);
  const [previousTab, setPreviousTab] = useState<Exclude<AppTab, 'pengaturan'>>(
    initialTab === 'pengaturan' ? 'beranda' : initialTab
  );
  const [subTab, setSubTab] = useState<string | undefined>(undefined);
  const [quickInputOpen, setQuickInputOpen] = useState(false);
  const [quickInputMode, setQuickInputMode] = useState<QuickInputMode>('activity');
  const [showOnboarding, setShowOnboarding] = useState<boolean>(readInitialOnboarding);

  const activeTabRef = useRef(activeTab);
  activeTabRef.current = activeTab;
  const previousTabRef = useRef(previousTab);
  previousTabRef.current = previousTab;
  const quickInputOpenRef = useRef(quickInputOpen);
  quickInputOpenRef.current = quickInputOpen;

  // Sync native Android StatusBar color whenever theme changes
  useEffect(() => {
    syncNativeStatusBar(state.profile.theme);
  }, [state.profile.theme]);

  // Register Android hardware back button & native keyboard/network lifecycle
  useEffect(() => {
    return registerNativeLifecycleHandlers({
      onBackButton: () => {
        if (quickInputOpenRef.current) {
          setQuickInputOpen(false);
          return true;
        }
        if (activeTabRef.current === 'pengaturan') {
          setActiveTab(previousTabRef.current);
          return true;
        }
        if (activeTabRef.current !== 'beranda') {
          setActiveTab('beranda');
          return true;
        }
        return false;
      },
    });
  }, []);

  const handleNavigate = (tab: AppTab, targetSubTab?: string) => {
    if (tab === 'pengaturan' && activeTab !== 'pengaturan') {
      setPreviousTab(activeTab);
    }
    setActiveTab(tab);
    setSubTab(targetSubTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenQuickInput = (mode: QuickInputMode = 'activity') => {
    setQuickInputMode(mode);
    setQuickInputOpen(true);
  };

  const handleDismissOnboarding = () => {
    setShowOnboarding(false);
    try {
      localStorage.setItem(ONBOARDING_STORAGE_KEY, '1');
    } catch {
      // Ignore storage quota errors
    }
  };

  const handleReplayOnboarding = () => {
    setShowOnboarding(true);
    try {
      localStorage.removeItem(ONBOARDING_STORAGE_KEY);
      localStorage.removeItem(LEGACY_ONBOARDING_KEY);
    } catch {
      // Ignore storage quota errors
    }
    handleNavigate('beranda');
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 flex">
      {/* Desktop Left Sidebar — 5 Simple Main Menus */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 border-r border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0E1629] z-30">
        <div className="h-16 px-5 flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800/80">
          <LiforaLogo size="md" />
          <div className="min-w-0">
            <span className="block font-display text-sm font-bold tracking-[0.06em] text-slate-900 dark:text-white leading-none">
              LIFORA
            </span>
            <span className="block text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
              Live Better. Stay Balanced.
            </span>
          </div>
        </div>

        <div className="px-3 pt-4 pb-2">
          <button
            type="button"
            onClick={() => handleOpenQuickInput('activity')}
            className="w-full min-h-[44px] rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Catat Aktivitas
          </button>
        </div>

        <nav aria-label="Menu Utama" className="flex-1 px-3 py-2 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full min-h-[44px] flex items-center justify-between gap-3 px-3.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-teal-600/10 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="whitespace-nowrap">{item.label}</span>
                </span>
                {item.id === 'perkembangan' && activeAlertsCount > 0 && (
                  <span
                    aria-label={`${activeAlertsCount} peringatan aktif`}
                    className="font-mono tabular-nums text-[11px] font-semibold text-amber-600 dark:text-amber-400"
                  >
                    {activeAlertsCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-100 dark:border-slate-800/80">
          <button
            type="button"
            onClick={() => handleNavigate('pengaturan')}
            className={`w-full min-h-[48px] flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
              activeTab === 'pengaturan'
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
                {syncStatus === 'error'
                  ? 'Sinkronisasi perlu dicoba ulang'
                  : pendingSync
                    ? 'Menunggu sinkronisasi cloud'
                    : 'Cloud Sync Aktif'}
              </p>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Compact Sticky Top Bar with Safe Area Inset */}
        <header className="sticky top-0 z-30 pt-safe border-b border-slate-200/80 dark:border-slate-800/80 bg-white/95 dark:bg-[#0B1120]/95 backdrop-blur-md">
          <div className="h-14 px-3 sm:px-6 lg:px-8 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="lg:hidden inline-flex items-center gap-2">
                <LiforaLogo size="sm" />
                <span className="font-display text-xs sm:text-sm font-bold tracking-[0.06em] text-slate-900 dark:text-white whitespace-nowrap">
                  LIFORA
                </span>
              </span>
              <span className="hidden lg:inline text-xs text-slate-500 dark:text-slate-400 truncate">
                LIFORA — Live Better. Stay Balanced. Build Your Future.
              </span>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleOpenQuickInput('activity')}
                className="min-h-[40px] px-3 sm:px-3.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span className="sm:hidden">Catat</span>
                <span className="hidden sm:inline">Catat Aktivitas</span>
              </button>

              <select
                aria-label="Pilih Bulan"
                value={state.activePeriod}
                onChange={(e) => setActivePeriod(e.target.value)}
                className="min-h-[40px] max-w-[116px] sm:max-w-none rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-2 sm:px-2.5 text-xs text-slate-800 dark:text-slate-200 cursor-pointer"
              >
                {PERIOD_OPTIONS.map((p) => (
                  <option key={p} value={p}>
                    {formatPeriodLabel(p)}
                  </option>
                ))}
              </select>

              <div className="hidden md:block">
                <PWAInstallButton compact />
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Ganti tema gelap atau terang"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                {state.profile.theme === 'dark' ? (
                  <Sun className="w-4 h-4" />
                ) : (
                  <Moon className="w-4 h-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => handleNavigate('pengaturan')}
                aria-label="Profil dan Pengaturan"
                className={`lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border cursor-pointer ${
                  activeTab === 'pengaturan'
                    ? 'border-teal-500 text-teal-600 dark:text-teal-400 bg-teal-500/10'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Visible Sync Failure / Pending Notice */}
        {authUser && (syncStatus === 'error' || (pendingSync && syncStatus !== 'syncing')) && (
          <div
            role="status"
            className="border-b border-amber-500/30 bg-amber-500/10 px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-800 dark:text-amber-200"
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span className="truncate sm:whitespace-normal">
                {syncError || 'Ada perubahan lokal yang belum tersinkron ke cloud LIFORA.'}
              </span>
            </div>
            <button
              type="button"
              onClick={syncNow}
              className="min-h-[34px] inline-flex items-center gap-1.5 px-3 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-medium shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Sinkronkan
            </button>
          </div>
        )}

        {/* Scrollable Workspace */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 pb-24 lg:pb-10">
          {activeTab === 'beranda' && (
            <HomeView
              showOnboarding={showOnboarding}
              onDismissOnboarding={handleDismissOnboarding}
              onNavigate={handleNavigate}
              onOpenQuickInput={handleOpenQuickInput}
            />
          )}
          {activeTab !== 'beranda' && (
            <Suspense fallback={<ViewLoadingFallback />}>
              {activeTab === 'aktivitas' && (
                <DailyLogView
                  initialSubTab={subTab}
                  onOpenQuickInput={() => handleOpenQuickInput('activity')}
                />
              )}
              {activeTab === 'perkembangan' && <ProgressView initialSubTab={subTab} />}
              {activeTab === 'keuangan' && (
                <FinanceView onOpenQuickFinance={() => handleOpenQuickInput('finance')} />
              )}
              {activeTab === 'advisor' && <AIAdvisorView />}
              {activeTab === 'pengaturan' && (
                <SettingsView
                  onBack={() => handleNavigate(previousTab)}
                  onReplayOnboarding={handleReplayOnboarding}
                />
              )}
            </Suspense>
          )}

          {/* Minimal Calm Brand Footer */}
          <footer className="mt-10 pt-5 border-t border-slate-200/70 dark:border-slate-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <span className="font-medium text-slate-600 dark:text-slate-300">
              LIFORA — Live Better. Stay Balanced. Build Your Future.
            </span>
            <span>Simple on the surface. Intelligent underneath.</span>
          </footer>
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation — 5 Thumb-Friendly Items */}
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
                className={`relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  active
                    ? 'text-teal-600 dark:text-teal-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium tracking-tight leading-none whitespace-nowrap">
                  {item.mobileLabel}
                </span>
                {item.id === 'perkembangan' && activeAlertsCount > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute top-1.5 right-3 w-1.5 h-1.5 rounded-full bg-amber-500"
                  />
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Sub-30-Second Quick Input Sheet */}
      <QuickInputSheet
        open={quickInputOpen}
        initialMode={quickInputMode}
        onClose={() => setQuickInputOpen(false)}
      />

      {/* Accessible Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-16 right-4 z-50 max-w-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg px-4 py-3 flex items-start gap-3"
        >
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
            aria-label="Tutup notifikasi"
            className="text-slate-400 hover:text-slate-600 cursor-pointer shrink-0 p-1"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
};

/**
 * Strict Application-Level Authentication Guard.
 * Blocks all private screens & personal data until Firebase Auth confirms a signed-in user
 * with a verified email address. Preserves safe deep-link targets across login.
 */
const LiforaAuthGuard: React.FC = () => {
  const { authAccess, authReady, toast, clearToast } = useLifeOS();
  const [intendedTab] = useState<AppTab>(() =>
    resolveSafeRedirectTab(window.location.pathname, window.location.search)
  );

  useEffect(() => {
    if (authReady) {
      hideNativeSplash();
    }
  }, [authReady]);

  if (authAccess === 'loading') {
    return <AuthLoadingScreen />;
  }

  if (authAccess === 'unauthenticated' || authAccess === 'unverified_email') {
    return (
      <>
        <AuthGateView />
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className="fixed top-4 right-4 z-50 max-w-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg px-4 py-3 flex items-start gap-3"
          >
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
              aria-label="Tutup notifikasi"
              className="text-slate-400 hover:text-slate-600 cursor-pointer shrink-0 p-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </>
    );
  }

  return <LiforaShell initialTab={intendedTab} />;
};

export default function App() {
  return (
    <AppErrorBoundary>
      <LifeOSProvider>
        <LiforaAuthGuard />
      </LifeOSProvider>
    </AppErrorBoundary>
  );
}
