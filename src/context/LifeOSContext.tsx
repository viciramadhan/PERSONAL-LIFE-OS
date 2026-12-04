import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  auth,
  signInWithGoogle,
  signOutUser,
  testFirestoreConnection,
} from '../firebase/client';
import {
  deleteSingleDocFromFirestore,
  getPendingSyncFlag,
  loadLocalState,
  loadUserStateFromFirestore,
  persistSingleDocToFirestore,
  saveLocalState,
  setPendingSyncFlag,
  syncFullStateToFirestore,
  syncSnapshotCorrectionAtomic,
} from '../firebase/repository';
import {
  createDefaultKpisForPeriod,
  createEmptyWorkspaceState,
  createSampleWorkspaceState,
} from '../data/defaultData';
import {
  evaluateOverallLifeKpi,
  validateDivisionWeights,
  type OverallKpiEvaluation,
} from '../engines/kpiEngine';
import { analyzeLifeBalance, type LifeBalanceSummary } from '../engines/lifeBalanceEngine';
import {
  buildTransactionDedupeKey,
  computeFinancialSummary,
  type FinancialSummary,
} from '../engines/financialEngine';
import { detectEarlyWarnings } from '../engines/earlyWarningEngine';
import { correctLockedSnapshot, createMonthlySnapshot } from '../engines/snapshotEngine';
import { mergeLocalAndCloudState, sanitizePhotoThumbnail } from '../engines/syncEngine';
import type {
  AIRecommendation,
  AIRecommendationItem,
  ActionPlan,
  AdvisorChatMessage,
  AdvisorMode,
  AlertStatus,
  DailyLog,
  DivisionId,
  FinancialBalanceSheet,
  FinancialTransaction,
  KPIIndicator,
  LifeAlert,
  LifeBalanceAssessment,
  LifeDivision,
  LifeOSState,
  LifeVision,
  StrategicGoal,
  UserProfile,
} from '../types/lifeos';

export interface ToastNotice {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface LifeOSContextValue {
  state: LifeOSState;
  authUser: User | null;
  authReady: boolean;
  syncStatus: 'local' | 'syncing' | 'synced' | 'offline' | 'error';
  pendingSync: boolean;
  syncError: string | null;
  lastSyncedAt: string | null;
  kpiEvaluation: OverallKpiEvaluation;
  lifeBalance: LifeBalanceSummary;
  monthlyFinance: FinancialSummary;
  alerts: LifeAlert[];
  activeAlertsCount: number;
  geminiVerified: boolean;
  toast: ToastNotice | null;
  clearToast: () => void;
  showToast: (type: ToastNotice['type'], message: string) => void;

  // Auth & Workspace
  handleGoogleSignIn: () => Promise<void>;
  handleSignOut: () => Promise<void>;
  syncNow: () => Promise<void>;
  setActivePeriod: (period: string) => void;
  toggleTheme: () => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  loadSampleData: () => void;
  resetEmptyWorkspace: () => void;

  // KPI & Divisions
  updateDivisionWeights: (weights: Record<DivisionId, number>) => { ok: boolean; error?: string };
  upsertKpiIndicator: (indicator: KPIIndicator) => void;
  deleteKpiIndicator: (id: string) => void;

  // Vision & Goals & Actions
  upsertVision: (vision: LifeVision) => void;
  deleteVision: (id: string) => void;
  upsertGoal: (goal: StrategicGoal) => void;
  postponeGoal: (id: string) => void;
  deleteGoal: (id: string) => void;
  upsertAction: (action: ActionPlan) => { ok: boolean; error?: string };
  deleteAction: (id: string) => void;

  // Daily Logs
  addDailyLog: (log: Omit<DailyLog, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => void;
  deleteDailyLog: (id: string) => void;

  // Finance
  addTransaction: (tx: Omit<FinancialTransaction, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
    ok: boolean;
    error?: string;
  };
  deleteTransaction: (id: string) => void;
  updateFinanceState: (updater: (prev: FinancialBalanceSheet) => FinancialBalanceSheet) => void;

  // Life Balance
  upsertBalanceAssessment: (
    divisionId: DivisionId,
    data: { importance: number; satisfaction: number; hoursPerWeek: number; notes: string }
  ) => void;

  // Snapshots & Alerts
  finalizeCurrentMonthSnapshot: (summaryNote: string) => { ok: boolean; error?: string };
  correctSnapshot: (
    period: string,
    fieldPath: 'overallKpiScore' | 'lifeBalanceScore' | 'totalIncome' | 'totalExpenses' | 'netWorth' | 'summaryNote',
    newValue: number | string,
    reason: string
  ) => { ok: boolean; error?: string };
  setAlertStatus: (alertId: string, status: AlertStatus) => void;

  // AI Advisor
  runAdvisorAnalysis: (
    mode: AdvisorMode,
    scenarioAssumptions?: Record<string, unknown>
  ) => Promise<{ ok: boolean; recommendation?: AIRecommendation; error?: string }>;
  sendAdvisorChat: (message: string) => Promise<{ ok: boolean; error?: string }>;
  adoptRecommendationToAction: (item: AIRecommendationItem) => { ok: boolean; error?: string };
}

const LifeOSContext = createContext<LifeOSContextValue | null>(null);

export const LifeOSProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<LifeOSState>(() => loadLocalState());
  const stateRef = useRef<LifeOSState>(state);
  stateRef.current = state;

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncStatus, setSyncStatus] = useState<LifeOSContextValue['syncStatus']>('local');
  const [pendingSync, setPendingSync] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [geminiVerified, setGeminiVerified] = useState(false);
  const [toast, setToast] = useState<ToastNotice | null>(null);

  const showToast = useCallback((type: ToastNotice['type'], message: string) => {
    setToast({ id: String(Date.now()), type, message });
  }, []);

  const clearToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(t);
  }, [toast]);

  // Sync theme class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.profile.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.profile.theme]);

  // Persist local cache on every state update (per-user isolated, offline-first)
  useEffect(() => {
    saveLocalState(state, authUser?.uid);
  }, [authUser?.uid, state]);

  // Startup connection validation & Firebase Auth listener with conflict-safe reconciliation
  useEffect(() => {
    testFirestoreConnection().then((res) => {
      if (res.offline) setSyncStatus('offline');
    });

    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (!user) {
        setSyncStatus('local');
        setPendingSync(false);
        setSyncError(null);
        return;
      }

      const localForUser = loadLocalState(user.uid);
      const hadPending = getPendingSyncFlag(user.uid);
      setSyncStatus('syncing');
      setSyncError(null);

      try {
        const cloudState = await loadUserStateFromFirestore(
          user.uid,
          user.displayName || 'Pengguna LIFORA',
          user.email || ''
        );

        if (cloudState) {
          const { merged, hasLocalNewer } = mergeLocalAndCloudState(
            localForUser,
            cloudState,
            user.uid
          );
          setState(merged);
          saveLocalState(merged, user.uid);

          if (hasLocalNewer || hadPending) {
            await syncFullStateToFirestore(merged, user.uid);
            setPendingSyncFlag(user.uid, false);
          }
          setPendingSync(false);
          setLastSyncedAt(new Date().toISOString());
          setSyncStatus('synced');
        } else {
          // First cloud login: associate current local state with signed-in user and upload all collections
          const migrated: LifeOSState = {
            ...localForUser,
            profile: {
              ...localForUser.profile,
              userId: user.uid,
              displayName: user.displayName || localForUser.profile.displayName || 'Pengguna LIFORA',
              email: user.email || localForUser.profile.email,
              updatedAt: new Date().toISOString(),
            },
          };
          setState(migrated);
          saveLocalState(migrated, user.uid);
          await syncFullStateToFirestore(migrated, user.uid);
          setPendingSyncFlag(user.uid, false);
          setPendingSync(false);
          setLastSyncedAt(new Date().toISOString());
          setSyncStatus('synced');
        }
      } catch (err) {
        console.error('Cloud load/sync error:', err);
        // Keep user's scoped local state accessible offline
        if (localForUser.profile.userId === user.uid || localForUser.profile.userId === 'local-user') {
          setState(localForUser);
        }
        setPendingSync(true);
        setPendingSyncFlag(user.uid, true);
        setSyncError('Tidak dapat terhubung ke cloud saat ini. Data tetap aman di perangkat Anda.');
        setSyncStatus(navigator.onLine ? 'error' : 'offline');
      }
    });

    return () => unsub();
  }, []);

  // Automatic reconnection sync when returning online
  useEffect(() => {
    const handleOnline = async () => {
      if (!authUser) return;
      const shouldPush = pendingSync || getPendingSyncFlag(authUser.uid) || syncStatus === 'offline' || syncStatus === 'error';
      if (!shouldPush) return;

      setSyncStatus('syncing');
      setSyncError(null);
      try {
        await syncFullStateToFirestore(stateRef.current, authUser.uid);
        setPendingSync(false);
        setPendingSyncFlag(authUser.uid, false);
        setLastSyncedAt(new Date().toISOString());
        setSyncStatus('synced');
        showToast('success', 'Koneksi pulih. Perubahan lokal berhasil disinkronkan ke cloud LIFORA.');
      } catch {
        setPendingSync(true);
        setPendingSyncFlag(authUser.uid, true);
        setSyncError('Sinkronisasi otomatis gagal. Ketuk Sinkronkan di Pengaturan untuk mencoba lagi.');
        setSyncStatus('error');
      }
    };

    const handleOffline = () => {
      if (authUser) setSyncStatus('offline');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [authUser, pendingSync, showToast, syncStatus]);

  const kpiEvaluation = useMemo(
    () => evaluateOverallLifeKpi(state.divisions, state.kpis, state.activePeriod, state.snapshots),
    [state.divisions, state.kpis, state.activePeriod, state.snapshots]
  );

  const lifeBalance = useMemo(
    () => analyzeLifeBalance(state.divisions, state.balanceAssessments, state.activePeriod),
    [state.divisions, state.balanceAssessments, state.activePeriod]
  );

  const monthlyFinance = useMemo(
    () =>
      computeFinancialSummary(
        state.transactions,
        state.financeState,
        state.activePeriod,
        'monthly'
      ),
    [state.transactions, state.financeState, state.activePeriod]
  );

  const alerts = useMemo(() => detectEarlyWarnings(state), [state]);
  const activeAlertsCount = useMemo(
    () => alerts.filter((a) => a.status === 'active').length,
    [alerts]
  );

  const markPendingOffline = useCallback((uid: string, message?: string) => {
    setPendingSync(true);
    setPendingSyncFlag(uid, true);
    setSyncStatus(navigator.onLine ? 'error' : 'offline');
    if (message) setSyncError(message);
  }, []);

  const bgSyncDoc = useCallback(
    (subcollection: string, docId: string, payload: Record<string, unknown>) => {
      if (!authUser) return;
      setSyncStatus('syncing');
      persistSingleDocToFirestore(authUser.uid, subcollection, docId, payload)
        .then(() => {
          setSyncError(null);
          setLastSyncedAt(new Date().toISOString());
          if (!getPendingSyncFlag(authUser.uid)) {
            setSyncStatus('synced');
          }
        })
        .catch(() => {
          markPendingOffline(
            authUser.uid,
            'Beberapa perubahan belum tersinkron ke cloud dan akan dikirim ulang saat koneksi stabil.'
          );
        });
    },
    [authUser, markPendingOffline]
  );

  const bgDeleteDoc = useCallback(
    (subcollection: string, docId: string) => {
      if (!authUser) return;
      deleteSingleDocFromFirestore(authUser.uid, subcollection, docId).catch(() => {
        markPendingOffline(
          authUser.uid,
          'Penghapusan lokal menunggu sinkronisasi cloud.'
        );
      });
    },
    [authUser, markPendingOffline]
  );

  const handleGoogleSignIn = useCallback(async () => {
    try {
      await signInWithGoogle();
      showToast('success', 'Berhasil masuk ke LIFORA dengan akun Google. Data sedang disinkronkan.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal masuk ke Google.';
      showToast('error', `Autentikasi gagal: ${msg}`);
    }
  }, [showToast]);

  const handleSignOut = useCallback(async () => {
    await signOutUser();
    // Isolate local session cleanly on sign-out so previous account data is never exposed to next user
    const cleanLocal = loadLocalState('local-user');
    setState(cleanLocal.profile.userId === 'local-user' ? cleanLocal : createEmptyWorkspaceState());
    setSyncStatus('local');
    setPendingSync(false);
    setSyncError(null);
    showToast('info', 'Anda telah keluar dari akun Google. LIFORA tetap siap digunakan secara lokal.');
  }, [showToast]);

  const syncNow = useCallback(async () => {
    if (!authUser) {
      showToast('info', 'Masuk dengan Google terlebih dahulu untuk menyinkronkan data ke cloud LIFORA.');
      return;
    }
    setSyncStatus('syncing');
    setSyncError(null);
    try {
      await syncFullStateToFirestore(state, authUser.uid);
      setPendingSync(false);
      setPendingSyncFlag(authUser.uid, false);
      setLastSyncedAt(new Date().toISOString());
      setSyncStatus('synced');
      showToast('success', 'Seluruh catatan LIFORA berhasil disinkronkan ke cloud.');
    } catch {
      markPendingOffline(
        authUser.uid,
        'Sinkronisasi cloud gagal. Perubahan Anda tetap aman tersimpan di perangkat ini.'
      );
      showToast('error', 'Sinkronisasi cloud gagal; data tetap aman di penyimpanan lokal.');
    }
  }, [authUser, markPendingOffline, showToast, state]);

  const setActivePeriod = useCallback((period: string) => {
    setState((prev) => {
      const hasKpis = prev.kpis.some((k) => k.period === period);
      const nextKpis = hasKpis
        ? prev.kpis
        : [...prev.kpis, ...createDefaultKpisForPeriod(prev.profile.userId, period, false)];
      return { ...prev, activePeriod: period, kpis: nextKpis };
    });
  }, []);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        theme: prev.profile.theme === 'dark' ? 'light' : 'dark',
        updatedAt: new Date().toISOString(),
      },
    }));
  }, []);

  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      setState((prev) => {
        const nextProfile = {
          ...prev.profile,
          ...patch,
          updatedAt: new Date().toISOString(),
        };
        const nextState = { ...prev, profile: nextProfile };
        if (authUser) {
          syncFullStateToFirestore(nextState, authUser.uid)
            .then(() => {
              setSyncStatus('synced');
              setSyncError(null);
              setLastSyncedAt(new Date().toISOString());
            })
            .catch(() =>
              markPendingOffline(authUser.uid, 'Perubahan profil tersimpan lokal dan menunggu sinkronisasi.')
            );
        }
        return nextState;
      });
      showToast('success', 'Pengaturan profil LIFORA berhasil disimpan.');
    },
    [authUser, markPendingOffline, showToast]
  );

  const loadSampleData = useCallback(() => {
    const uid = authUser?.uid || state.profile.userId;
    const name = authUser?.displayName || 'Arif Pratama';
    const email = authUser?.email || '';
    const sample = createSampleWorkspaceState(uid, name, email);
    sample.profile.theme = state.profile.theme;
    setState(sample);
    if (authUser) {
      setPendingSync(true);
      setPendingSyncFlag(authUser.uid, true);
    }
    showToast('success', 'Data contoh LIFORA berhasil dimuat.');
  }, [authUser, state.profile.theme, state.profile.userId, showToast]);

  const resetEmptyWorkspace = useCallback(() => {
    const uid = authUser?.uid || state.profile.userId;
    const name = authUser?.displayName || state.profile.displayName;
    const email = authUser?.email || state.profile.email;
    const empty = createEmptyWorkspaceState(uid, name, email);
    empty.profile.theme = state.profile.theme;
    setState(empty);
    showToast('info', 'Ruang kerja lokal dibersihkan ke kondisi kosong.');
  }, [authUser, state.profile.displayName, state.profile.email, state.profile.theme, state.profile.userId, showToast]);

  const updateDivisionWeights = useCallback(
    (weights: Record<DivisionId, number>) => {
      const now = new Date().toISOString();
      const candidate: LifeDivision[] = state.divisions.map((d) => ({
        ...d,
        weight: Number(weights[d.id] ?? d.weight),
        updatedAt: now,
      }));
      const validation = validateDivisionWeights(candidate);
      if (!validation.valid) {
        return { ok: false, error: validation.errors[0] };
      }
      setState((prev) => ({ ...prev, divisions: candidate }));
      if (authUser) {
        candidate.forEach((d) =>
          bgSyncDoc('divisions', d.id, {
            id: d.id,
            name: d.name,
            weight: d.weight,
            description: d.description,
          })
        );
      }
      showToast('success', 'Bobot 7 aspek kehidupan diperbarui (total tepat 100%).');
      return { ok: true };
    },
    [authUser, bgSyncDoc, showToast, state.divisions]
  );

  const upsertKpiIndicator = useCallback(
    (indicator: KPIIndicator) => {
      const now = new Date().toISOString();
      const item: KPIIndicator = {
        ...indicator,
        userId: state.profile.userId,
        updatedAt: now,
        createdAt: indicator.createdAt || now,
      };
      setState((prev) => {
        const exists = prev.kpis.some((k) => k.id === item.id);
        return {
          ...prev,
          kpis: exists ? prev.kpis.map((k) => (k.id === item.id ? item : k)) : [...prev.kpis, item],
        };
      });
      bgSyncDoc('kpis', item.id, {
        id: item.id,
        divisionId: item.divisionId,
        name: item.name,
        target: item.target,
        actual: item.actual,
        unit: item.unit,
        weight: item.weight,
        allowOverachievement: item.allowOverachievement,
        period: item.period,
        evidence: item.evidence,
        notes: item.notes,
      });
    },
    [bgSyncDoc, state.profile.userId]
  );

  const deleteKpiIndicator = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, kpis: prev.kpis.filter((k) => k.id !== id) }));
      bgDeleteDoc('kpis', id);
      showToast('info', 'Indikator perkembangan dihapus.');
    },
    [bgDeleteDoc, showToast]
  );

  const upsertVision = useCallback(
    (vision: LifeVision) => {
      const now = new Date().toISOString();
      const item: LifeVision = {
        ...vision,
        userId: state.profile.userId,
        createdAt: vision.createdAt || now,
        updatedAt: now,
      };
      setState((prev) => {
        const exists = prev.visions.some((v) => v.id === item.id);
        return {
          ...prev,
          visions: exists
            ? prev.visions.map((v) => (v.id === item.id ? item : v))
            : [...prev.visions, item],
        };
      });
      bgSyncDoc('visions', item.id, {
        id: item.id,
        category: item.category,
        title: item.title,
        description: item.description,
        targetYear: item.targetYear,
        priority: item.priority,
        progress: item.progress,
        linkedGoalIds: item.linkedGoalIds.slice(0, 30),
      });
      showToast('success', 'Visi jangka panjang berhasil disimpan.');
    },
    [bgSyncDoc, showToast, state.profile.userId]
  );

  const deleteVision = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, visions: prev.visions.filter((v) => v.id !== id) }));
      bgDeleteDoc('visions', id);
      showToast('info', 'Visi dihapus.');
    },
    [bgDeleteDoc, showToast]
  );

  const upsertGoal = useCallback(
    (goal: StrategicGoal) => {
      const now = new Date().toISOString();
      const item: StrategicGoal = {
        ...goal,
        userId: state.profile.userId,
        createdAt: goal.createdAt || now,
        updatedAt: now,
      };
      setState((prev) => {
        const exists = prev.goals.some((g) => g.id === item.id);
        return {
          ...prev,
          goals: exists
            ? prev.goals.map((g) => (g.id === item.id ? item : g))
            : [...prev.goals, item],
        };
      });
      bgSyncDoc('goals', item.id, {
        id: item.id,
        level: item.level,
        visionId: item.visionId || null,
        parentId: item.parentId || null,
        divisionId: item.divisionId,
        title: item.title,
        description: item.description,
        startDate: item.startDate,
        targetDate: item.targetDate,
        baseline: item.baseline,
        targetValue: item.targetValue,
        actualValue: item.actualValue,
        unit: item.unit,
        priority: item.priority,
        status: item.status,
        postponedCount: item.postponedCount,
        evidence: item.evidence,
        dependencyIds: item.dependencyIds.slice(0, 20),
      });
      showToast('success', 'Target utama berhasil disimpan.');
    },
    [bgSyncDoc, showToast, state.profile.userId]
  );

  const postponeGoal = useCallback(
    (id: string) => {
      const target = state.goals.find((g) => g.id === id);
      if (!target) return;
      upsertGoal({
        ...target,
        status: 'postponed',
        postponedCount: (target.postponedCount || 0) + 1,
      });
    },
    [state.goals, upsertGoal]
  );

  const deleteGoal = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, goals: prev.goals.filter((g) => g.id !== id) }));
      bgDeleteDoc('goals', id);
      showToast('info', 'Target dihapus.');
    },
    [bgDeleteDoc, showToast]
  );

  const upsertAction = useCallback(
    (action: ActionPlan): { ok: boolean; error?: string } => {
      const activeTopCount = state.actions.filter(
        (a) => a.isTopPriority && a.status !== 'done' && a.id !== action.id
      ).length;
      if (action.isTopPriority && action.status !== 'done' && activeTopCount >= 3) {
        return {
          ok: false,
          error:
            'Batas prioritas tercapai: maksimal 3 prioritas utama aktif pada satu waktu agar fokus tetap terjaga.',
        };
      }

      const now = new Date().toISOString();
      const item: ActionPlan = {
        ...action,
        userId: state.profile.userId,
        createdAt: action.createdAt || now,
        updatedAt: now,
      };
      setState((prev) => {
        const exists = prev.actions.some((a) => a.id === item.id);
        return {
          ...prev,
          actions: exists
            ? prev.actions.map((a) => (a.id === item.id ? item : a))
            : [item, ...prev.actions],
        };
      });
      bgSyncDoc('actions', item.id, {
        id: item.id,
        title: item.title,
        horizon: item.horizon,
        divisionId: item.divisionId,
        kpiId: item.kpiId || null,
        goalId: item.goalId || null,
        deadline: item.deadline,
        isTopPriority: item.isTopPriority,
        status: item.status,
        notes: item.notes,
      });
      return { ok: true };
    },
    [bgSyncDoc, state.actions, state.profile.userId]
  );

  const deleteAction = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, actions: prev.actions.filter((a) => a.id !== id) }));
      bgDeleteDoc('actions', id);
    },
    [bgDeleteDoc]
  );

  const addDailyLog = useCallback(
    (log: Omit<DailyLog, 'id' | 'userId' | 'createdAt' | 'updatedAt'>) => {
      const now = new Date().toISOString();
      const safePhoto = sanitizePhotoThumbnail(log.photoThumbnail);
      const item: DailyLog = {
        ...log,
        photoThumbnail: safePhoto,
        id: `log-${Date.now()}`,
        userId: state.profile.userId,
        createdAt: now,
        updatedAt: now,
      };
      setState((prev) => ({ ...prev, dailyLogs: [item, ...prev.dailyLogs] }));
      bgSyncDoc('dailyLogs', item.id, {
        id: item.id,
        date: item.date,
        time: item.time,
        divisionId: item.divisionId,
        category: item.category,
        title: item.title,
        numericValue: item.numericValue ?? null,
        unit: item.unit || null,
        mood: item.mood,
        satisfaction: item.satisfaction,
        notes: item.notes,
        photoThumbnail: safePhoto || null,
      });
      showToast('success', 'Aktivitas harian berhasil dicatat.');
    },
    [bgSyncDoc, showToast, state.profile.userId]
  );

  const deleteDailyLog = useCallback(
    (id: string) => {
      setState((prev) => ({ ...prev, dailyLogs: prev.dailyLogs.filter((l) => l.id !== id) }));
      bgDeleteDoc('dailyLogs', id);
    },
    [bgDeleteDoc]
  );

  const addTransaction = useCallback(
    (
      tx: Omit<FinancialTransaction, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
    ): { ok: boolean; error?: string } => {
      if (!Number.isFinite(tx.amount) || tx.amount <= 0) {
        return { ok: false, error: 'Nominal transaksi harus lebih besar dari Rp 0.' };
      }
      const dedupeKey = buildTransactionDedupeKey(tx.type, tx.category, tx.amount, tx.date, tx.notes);
      const isDuplicate = state.transactions.some((existing) => {
        const existingKey =
          existing.dedupeKey ||
          buildTransactionDedupeKey(
            existing.type,
            existing.category,
            existing.amount,
            existing.date,
            existing.notes
          );
        return existingKey === dedupeKey;
      });
      if (isDuplicate) {
        return {
          ok: false,
          error: 'Transaksi identik sudah tercatat pada tanggal ini (proteksi anti-duplikasi).',
        };
      }

      const now = new Date().toISOString();
      const item: FinancialTransaction = {
        ...tx,
        id: `tx-${Date.now()}`,
        userId: state.profile.userId,
        dedupeKey,
        createdAt: now,
        updatedAt: now,
      };
      setState((prev) => ({ ...prev, transactions: [item, ...prev.transactions] }));
      bgSyncDoc('transactions', item.id, {
        id: item.id,
        type: item.type,
        category: item.category,
        amount: item.amount,
        date: item.date,
        notes: item.notes,
        dedupeKey,
      });
      showToast('success', 'Transaksi keuangan berhasil dicatat.');
      return { ok: true };
    },
    [bgSyncDoc, showToast, state.profile.userId, state.transactions]
  );

  const deleteTransaction = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        transactions: prev.transactions.filter((t) => t.id !== id),
      }));
      bgDeleteDoc('transactions', id);
    },
    [bgDeleteDoc]
  );

  const updateFinanceState = useCallback(
    (updater: (prev: FinancialBalanceSheet) => FinancialBalanceSheet) => {
      setState((prev) => {
        const next = {
          ...updater(prev.financeState),
          updatedAt: new Date().toISOString(),
        };
        bgSyncDoc('financeState', 'current', {
          id: 'current',
          emergencyFundCurrent: next.emergencyFundCurrent,
          emergencyFundTarget: next.emergencyFundTarget,
          assets: next.assets.slice(0, 50),
          liabilities: next.liabilities.slice(0, 50),
          financialGoals: next.financialGoals.slice(0, 30),
          customIncomeCategories: next.customIncomeCategories.slice(0, 30),
          customExpenseCategories: next.customExpenseCategories.slice(0, 40),
        });
        return { ...prev, financeState: next };
      });
    },
    [bgSyncDoc]
  );

  const upsertBalanceAssessment = useCallback(
    (
      divisionId: DivisionId,
      data: { importance: number; satisfaction: number; hoursPerWeek: number; notes: string }
    ) => {
      const now = new Date().toISOString();
      const id = `bal-${divisionId}-${state.activePeriod}`;
      const item: LifeBalanceAssessment = {
        id,
        userId: state.profile.userId,
        period: state.activePeriod,
        divisionId,
        importance: Math.min(5, Math.max(1, data.importance)),
        satisfaction: Math.min(5, Math.max(1, data.satisfaction)),
        hoursPerWeek: Math.min(168, Math.max(0, data.hoursPerWeek)),
        notes: data.notes,
        createdAt: now,
        updatedAt: now,
      };
      setState((prev) => {
        const exists = prev.balanceAssessments.some((a) => a.id === id);
        return {
          ...prev,
          balanceAssessments: exists
            ? prev.balanceAssessments.map((a) => (a.id === id ? item : a))
            : [...prev.balanceAssessments, item],
        };
      });
      bgSyncDoc('balanceAssessments', id, {
        id,
        period: item.period,
        divisionId: item.divisionId,
        importance: item.importance,
        satisfaction: item.satisfaction,
        hoursPerWeek: item.hoursPerWeek,
        notes: item.notes,
      });
    },
    [bgSyncDoc, state.activePeriod, state.profile.userId]
  );

  const finalizeCurrentMonthSnapshot = useCallback(
    (summaryNote: string): { ok: boolean; error?: string } => {
      const res = createMonthlySnapshot(state, state.activePeriod, summaryNote);
      if (!res.success || !res.snapshot) {
        return { ok: false, error: res.error };
      }
      const snap = res.snapshot;
      setState((prev) => ({
        ...prev,
        snapshots: [...prev.snapshots, snap].sort((a, b) => a.period.localeCompare(b.period)),
      }));
      bgSyncDoc('snapshots', snap.period, {
        id: snap.period,
        period: snap.period,
        locked: true,
        overallKpiScore: snap.overallKpiScore,
        lifeBalanceScore: snap.lifeBalanceScore,
        dataCoveragePercent: snap.dataCoveragePercent,
        netWorth: snap.netWorth,
        savingsRatio: snap.savingsRatio,
        totalIncome: snap.totalIncome,
        totalExpenses: snap.totalExpenses,
        divisionScores: snap.divisionScores,
        correctionCount: 0,
        summaryNote: snap.summaryNote,
      });
      showToast('success', `Rekap bulanan periode ${snap.period} berhasil dikunci.`);
      return { ok: true };
    },
    [bgSyncDoc, showToast, state]
  );

  const correctSnapshot = useCallback(
    (
      period: string,
      fieldPath:
        | 'overallKpiScore'
        | 'lifeBalanceScore'
        | 'totalIncome'
        | 'totalExpenses'
        | 'netWorth'
        | 'summaryNote',
      newValue: number | string,
      reason: string
    ): { ok: boolean; error?: string } => {
      const target = state.snapshots.find((s) => s.period === period);
      if (!target) return { ok: false, error: 'Rekap bulanan periode tersebut tidak ditemukan.' };
      const res = correctLockedSnapshot(target, fieldPath, newValue, reason);
      if (!res.success || !res.updatedSnapshot || !res.auditRecord) {
        return { ok: false, error: res.error };
      }
      const { updatedSnapshot, auditRecord } = res;
      setState((prev) => ({
        ...prev,
        snapshots: prev.snapshots.map((s) => (s.period === period ? updatedSnapshot : s)),
        auditRecords: [auditRecord, ...prev.auditRecords],
      }));
      if (authUser) {
        syncSnapshotCorrectionAtomic(authUser.uid, updatedSnapshot, auditRecord).catch(() =>
          markPendingOffline(authUser.uid, 'Koreksi rekap tersimpan lokal dan menunggu sinkronisasi.')
        );
      }
      showToast('success', `Koreksi rekap ${period} tersimpan beserta catatan audit.`);
      return { ok: true };
    },
    [authUser, markPendingOffline, showToast, state.snapshots]
  );

  const setAlertStatus = useCallback(
    (alertId: string, status: AlertStatus) => {
      setState((prev) => ({
        ...prev,
        alertOverrides: { ...prev.alertOverrides, [alertId]: status },
      }));
      const found = alerts.find((a) => a.id === alertId);
      if (found) {
        bgSyncDoc('alerts', alertId, {
          id: alertId,
          ruleCode: found.ruleCode,
          severity: found.severity,
          status,
          condition: found.condition,
          supportingData: found.supportingData,
        });
      }
    },
    [alerts, bgSyncDoc]
  );

  const buildAdvisorContextSnapshot = useCallback(() => {
    return {
      activePeriod: state.activePeriod,
      profile: {
        displayName: state.profile.displayName,
        monthlyExpenseBudget: state.profile.monthlyExpenseBudget,
        emergencyFundTargetMonths: state.profile.emergencyFundTargetMonths,
        targetSavingsRatio: state.profile.targetSavingsRatio,
      },
      kpiOverview: {
        overallScore: kpiEvaluation.overallScore,
        status: kpiEvaluation.status,
        dataCoveragePercent: kpiEvaluation.dataCoveragePercent,
        measuredIndicators: `${kpiEvaluation.measuredIndicatorsCount}/${kpiEvaluation.totalIndicatorsCount}`,
        divisions: kpiEvaluation.divisions.map((d) => ({
          id: d.divisionId,
          name: d.name,
          weight: d.weight,
          score: d.score,
          status: d.status,
          deltaVsPrevMonth: d.delta,
          coveragePercent: d.dataCoveragePercent,
          unmeasuredIndicators: d.indicators
            .filter((i) => i.status === 'NOT_ASSESSED')
            .map((i) => i.name),
        })),
      },
      lifeBalance: {
        lifeBalanceScore: lifeBalance.lifeBalanceScore,
        totalTrackedHoursPerWeek: lifeBalance.totalTrackedHours,
        highPriorityAreas: lifeBalance.highPriorityAreas.map((i) => ({
          division: i.divisionName,
          importance: i.importance,
          satisfaction: i.satisfaction,
          priorityGap: i.priorityGap,
          hoursPerWeek: i.hoursPerWeek,
        })),
        allDivisions: lifeBalance.items.map((i) => ({
          division: i.divisionName,
          importance: i.importance,
          satisfaction: i.satisfaction,
          priorityGap: i.priorityGap,
          hoursPerWeek: i.hoursPerWeek,
          timeSharePercent: i.timeSharePercent,
        })),
      },
      financialCenter: {
        totalIncome: monthlyFinance.totalIncome,
        totalExpenses: monthlyFinance.totalExpenses,
        totalDebtPayments: monthlyFinance.totalDebtPayments,
        netCashFlow: monthlyFinance.netCashFlow,
        savingsRatioPercent: monthlyFinance.savingsRatio,
        totalAssets: monthlyFinance.totalAssets,
        totalLiabilities: monthlyFinance.totalLiabilities,
        netWorth: monthlyFinance.netWorth,
        emergencyFundCurrent: monthlyFinance.emergencyFundCurrent,
        emergencyFundTarget: monthlyFinance.emergencyFundTarget,
        topExpenseCategories: monthlyFinance.expenseByCategory.slice(0, 4),
      },
      visions10Year: state.visions.map((v) => ({
        category: v.category,
        title: v.title,
        targetYear: v.targetYear,
        progress: v.progress,
      })),
      goals: state.goals.map((g) => ({
        level: g.level,
        divisionId: g.divisionId,
        title: g.title,
        status: g.status,
        priority: g.priority,
        postponedCount: g.postponedCount,
        progressPercent:
          g.targetValue > g.baseline
            ? Math.round(((g.actualValue - g.baseline) / (g.targetValue - g.baseline)) * 100)
            : 0,
      })),
      activeTopActions: state.actions
        .filter((a) => a.isTopPriority && a.status !== 'done')
        .map((a) => ({ title: a.title, divisionId: a.divisionId, deadline: a.deadline })),
      activeEarlyWarnings: alerts
        .filter((a) => a.status === 'active')
        .map((a) => ({
          severity: a.severity,
          condition: a.condition,
          supportingData: a.supportingData,
        })),
      historicalTrend: state.snapshots.slice(-6).map((s) => ({
        period: s.period,
        overallKpiScore: s.overallKpiScore,
        lifeBalanceScore: s.lifeBalanceScore,
        netWorth: s.netWorth,
        savingsRatio: s.savingsRatio,
        divisionScores: s.divisionScores,
      })),
    };
  }, [alerts, kpiEvaluation, lifeBalance, monthlyFinance, state]);

  const getAdvisorAuthHeaders = useCallback(async (): Promise<
    { ok: true; headers: Record<string, string> } | { ok: false; error: string }
  > => {
    if (!authUser) {
      return {
        ok: false,
        error: 'Masuk dengan akun Google terlebih dahulu untuk menggunakan AI Advisor LIFORA.',
      };
    }
    try {
      const idToken = await authUser.getIdToken();
      return {
        ok: true,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
      };
    } catch {
      return {
        ok: false,
        error: 'Sesi login Anda perlu diperbarui. Silakan masuk kembali dengan akun Google.',
      };
    }
  }, [authUser]);

  const runAdvisorAnalysis = useCallback(
    async (
      mode: AdvisorMode,
      scenarioAssumptions?: Record<string, unknown>
    ): Promise<{ ok: boolean; recommendation?: AIRecommendation; error?: string }> => {
      const authHeaders = await getAdvisorAuthHeaders();
      if (!authHeaders.ok) {
        return { ok: false, error: authHeaders.error };
      }

      try {
        const res = await fetch('/api/advisor/analyze', {
          method: 'POST',
          headers: authHeaders.headers,
          body: JSON.stringify({
            mode,
            contextSnapshot: buildAdvisorContextSnapshot(),
            scenarioAssumptions,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || 'Gagal menjalankan analisis AI.' };
        }

        const now = new Date().toISOString();
        const r = data.result;
        const conf =
          r.confidenceLevel === 'high' || r.confidenceLevel === 'low'
            ? r.confidenceLevel
            : 'medium';
        const rec: AIRecommendation = {
          id: `ai-${mode}-${Date.now()}`,
          userId: state.profile.userId,
          mode,
          title: String(r.title || 'Analisis LIFORA'),
          summary: String(r.summary || ''),
          confidenceLevel: conf,
          facts: Array.isArray(r.facts) ? r.facts : [],
          assumptions: Array.isArray(r.assumptions) ? r.assumptions : [],
          risks: Array.isArray(r.risks) ? r.risks : [],
          reflectionQuestions: Array.isArray(r.reflectionQuestions) ? r.reflectionQuestions : [],
          items: Array.isArray(r.items) ? r.items : [],
          createdAt: now,
          updatedAt: now,
        };

        setGeminiVerified(true);
        setState((prev) => ({
          ...prev,
          aiRecommendations: [rec, ...prev.aiRecommendations].slice(0, 20),
        }));
        bgSyncDoc('aiRecommendations', rec.id, {
          id: rec.id,
          mode: rec.mode,
          title: rec.title.slice(0, 200),
          summary: rec.summary.slice(0, 4000),
          confidenceLevel: rec.confidenceLevel,
          items: rec.items.slice(0, 20),
        });
        return { ok: true, recommendation: rec };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Koneksi ke server AI gagal.';
        return { ok: false, error: msg };
      }
    },
    [bgSyncDoc, buildAdvisorContextSnapshot, getAdvisorAuthHeaders, state.profile.userId]
  );

  const sendAdvisorChat = useCallback(
    async (message: string): Promise<{ ok: boolean; error?: string }> => {
      const authHeaders = await getAdvisorAuthHeaders();
      if (!authHeaders.ok) {
        return { ok: false, error: authHeaders.error };
      }

      const trimmed = message.trim();
      const userMsg: AdvisorChatMessage = {
        id: `msg-u-${Date.now()}`,
        role: 'user',
        content: trimmed,
        timestamp: new Date().toISOString(),
      };

      setState((prev) => ({
        ...prev,
        chatHistory: [...prev.chatHistory, userMsg],
      }));

      try {
        const res = await fetch('/api/advisor/chat', {
          method: 'POST',
          headers: authHeaders.headers,
          body: JSON.stringify({
            message: trimmed,
            history: state.chatHistory.slice(-8).map((m) => ({ role: m.role, content: m.content })),
            contextSnapshot: buildAdvisorContextSnapshot(),
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || 'Gagal mendapatkan balasan AI Advisor.' };
        }

        const assistantMsg: AdvisorChatMessage = {
          id: `msg-a-${Date.now()}`,
          role: 'assistant',
          content: String(data.result?.reply || ''),
          structuredItems: Array.isArray(data.result?.structuredItems)
            ? data.result.structuredItems
            : [],
          timestamp: new Date().toISOString(),
        };
        setGeminiVerified(true);
        setState((prev) => ({
          ...prev,
          chatHistory: [...prev.chatHistory, assistantMsg],
        }));
        return { ok: true };
      } catch (err) {
        return {
          ok: false,
          error: err instanceof Error ? err.message : 'Koneksi ke server AI gagal.',
        };
      }
    },
    [buildAdvisorContextSnapshot, getAdvisorAuthHeaders, state.chatHistory]
  );

  const adoptRecommendationToAction = useCallback(
    (item: AIRecommendationItem): { ok: boolean; error?: string } => {
      const validDivs: DivisionId[] = [
        'financial',
        'family',
        'health',
        'career',
        'income',
        'personal_dev',
        'happiness',
      ];
      const divisionId: DivisionId =
        item.divisionId && validDivs.includes(item.divisionId) ? item.divisionId : 'personal_dev';

      const deadline = new Date(Date.now() + 7 * 86400_000).toISOString().slice(0, 10);
      const res = upsertAction({
        id: `act-ai-${Date.now()}`,
        userId: state.profile.userId,
        title: item.suggestedAction.slice(0, 180) || item.title.slice(0, 180),
        horizon: 'weekly',
        divisionId,
        deadline,
        isTopPriority: false,
        status: 'todo',
        notes: `Diadopsi dari AI Advisor LIFORA (${item.title}). Data pendukung: ${item.supportingData}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      if (res.ok) {
        showToast('success', 'Saran ditambahkan ke Daftar Tindakan (atas persetujuan Anda).');
      }
      return res;
    },
    [showToast, state.profile.userId, upsertAction]
  );

  const value: LifeOSContextValue = {
    state,
    authUser,
    authReady,
    syncStatus,
    pendingSync,
    syncError,
    lastSyncedAt,
    kpiEvaluation,
    lifeBalance,
    monthlyFinance,
    alerts,
    activeAlertsCount,
    geminiVerified,
    toast,
    clearToast,
    showToast,
    handleGoogleSignIn,
    handleSignOut,
    syncNow,
    setActivePeriod,
    toggleTheme,
    updateProfile,
    loadSampleData,
    resetEmptyWorkspace,
    updateDivisionWeights,
    upsertKpiIndicator,
    deleteKpiIndicator,
    upsertVision,
    deleteVision,
    upsertGoal,
    postponeGoal,
    deleteGoal,
    upsertAction,
    deleteAction,
    addDailyLog,
    deleteDailyLog,
    addTransaction,
    deleteTransaction,
    updateFinanceState,
    upsertBalanceAssessment,
    finalizeCurrentMonthSnapshot,
    correctSnapshot,
    setAlertStatus,
    runAdvisorAnalysis,
    sendAdvisorChat,
    adoptRecommendationToAction,
  };

  return <LifeOSContext.Provider value={value}>{children}</LifeOSContext.Provider>;
};

export function useLifeOS() {
  const ctx = useContext(LifeOSContext);
  if (!ctx) throw new Error('useLifeOS must be used inside LifeOSProvider');
  return ctx;
}
