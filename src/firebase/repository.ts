import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
  type DocumentData,
  type Timestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './client';
import { sanitizePhotoThumbnail } from '../engines/syncEngine';
import type {
  AIRecommendation,
  ActionPlan,
  AuditRecord,
  DailyLog,
  FinancialBalanceSheet,
  FinancialTransaction,
  KPIIndicator,
  LifeBalanceAssessment,
  LifeDivision,
  LifeOSState,
  LifeVision,
  MonthlySnapshot,
  StrategicGoal,
  UserProfile,
} from '../types/lifeos';
import { createEmptyWorkspaceState, DIVISION_META } from '../data/defaultData';

export const LIFORA_STORAGE_KEY = 'lifora_state_v1';
export const LEGACY_STORAGE_KEY = 'personal_life_os_state_v1';
const USER_STORAGE_PREFIX = 'lifora_state_user_';
const PENDING_SYNC_PREFIX = 'lifora_pending_sync_';

function toIsoString(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object' && 'toDate' in value) {
    return (value as Timestamp).toDate().toISOString();
  }
  return new Date().toISOString();
}

function getStorageKey(userId?: string): string {
  if (userId && userId !== 'local-user') {
    return `${USER_STORAGE_PREFIX}${userId}`;
  }
  return LIFORA_STORAGE_KEY;
}

function parseStoredState(raw: string | null): LifeOSState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as LifeOSState;
    if (parsed && parsed.profile && Array.isArray(parsed.divisions)) {
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Loads local state with automatic backward-compatible migration from PERSONAL-LIFE-OS keys.
 * Supports per-user scoped caches so multiple accounts on the same device never mix data.
 */
export function loadLocalState(userId?: string): LifeOSState {
  try {
    if (userId && userId !== 'local-user') {
      const scoped = parseStoredState(localStorage.getItem(getStorageKey(userId)));
      if (scoped) return scoped;
    }

    const liforaStored = parseStoredState(localStorage.getItem(LIFORA_STORAGE_KEY));
    if (liforaStored) {
      // Only reuse anonymous/same-user local cache; never leak another signed-in user's cache
      if (
        !userId ||
        liforaStored.profile.userId === 'local-user' ||
        liforaStored.profile.userId === userId
      ) {
        return liforaStored;
      }
    }

    // Safe one-way migration from legacy PERSONAL-LIFE-OS localStorage key
    const legacyStored = parseStoredState(localStorage.getItem(LEGACY_STORAGE_KEY));
    if (legacyStored) {
      try {
        localStorage.setItem(LIFORA_STORAGE_KEY, JSON.stringify(legacyStored));
      } catch {
        // Ignore quota warnings during migration
      }
      if (
        !userId ||
        legacyStored.profile.userId === 'local-user' ||
        legacyStored.profile.userId === userId
      ) {
        return legacyStored;
      }
    }
  } catch (err) {
    console.warn('Gagal membaca cache lokal, menyiapkan ruang kerja kosong:', err);
  }
  return createEmptyWorkspaceState(userId || 'local-user');
}

export function saveLocalState(state: LifeOSState, userId?: string): void {
  try {
    const effectiveUid = userId || state.profile.userId;
    if (!effectiveUid || effectiveUid === 'signed-out') return;
    const key = getStorageKey(effectiveUid);
    localStorage.setItem(key, JSON.stringify(state));
  } catch (err) {
    console.warn('Gagal menyimpan ke localStorage:', err);
  }
}

/**
 * Clears cached private data for a specific signed-out or deleted account from this device.
 */
export function clearUserLocalCache(userId?: string): void {
  try {
    if (userId && userId !== 'local-user' && userId !== 'signed-out') {
      localStorage.removeItem(`${USER_STORAGE_PREFIX}${userId}`);
      localStorage.removeItem(`${PENDING_SYNC_PREFIX}${userId}`);
    }
    // Also clear shared/legacy key if it belonged to the signed-out user
    for (const key of [LIFORA_STORAGE_KEY, LEGACY_STORAGE_KEY]) {
      const stored = parseStoredState(localStorage.getItem(key));
      if (stored && userId && stored.profile.userId === userId) {
        localStorage.removeItem(key);
      }
    }
  } catch {
    // Ignore storage cleanup errors
  }
}

export function getPendingSyncFlag(userId: string): boolean {
  try {
    return localStorage.getItem(`${PENDING_SYNC_PREFIX}${userId}`) === '1';
  } catch {
    return false;
  }
}

export function setPendingSyncFlag(userId: string, pending: boolean): void {
  try {
    const key = `${PENDING_SYNC_PREFIX}${userId}`;
    if (pending) localStorage.setItem(key, '1');
    else localStorage.removeItem(key);
  } catch {
    // Ignore storage quota errors
  }
}

export async function loadUserStateFromFirestore(
  userId: string,
  fallbackName: string,
  fallbackEmail: string
): Promise<LifeOSState | null> {
  const userPath = `users/${userId}`;
  try {
    const profileSnap = await getDoc(doc(db, 'users', userId));
    if (!profileSnap.exists()) {
      return null;
    }

    const p = profileSnap.data();
    const profile: UserProfile = {
      userId,
      displayName: String(p.displayName || fallbackName || 'Pengguna LIFORA'),
      email: String(p.email || fallbackEmail || ''),
      currency: String(p.currency || 'IDR'),
      theme: p.theme === 'light' ? 'light' : 'dark',
      monthlyExpenseBudget: Number(p.monthlyExpenseBudget || 0),
      emergencyFundTargetMonths: Number(p.emergencyFundTargetMonths || 6),
      targetSavingsRatio: Number(p.targetSavingsRatio || 20),
      createdAt: toIsoString(p.createdAt),
      updatedAt: toIsoString(p.updatedAt),
    };

    const fetchScoped = async (sub: string) => {
      const subPath = `users/${userId}/${sub}`;
      try {
        const q = query(collection(db, 'users', userId, sub), where('userId', '==', userId));
        const snap = await getDocs(q);
        return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, subPath);
      }
    };

    const [
      divDocs,
      kpiDocs,
      visionDocs,
      goalDocs,
      actionDocs,
      logDocs,
      txDocs,
      finStateDocs,
      balDocs,
      snapDocs,
      auditDocs,
      aiDocs,
      alertDocs,
    ] = await Promise.all([
      fetchScoped('divisions'),
      fetchScoped('kpis'),
      fetchScoped('visions'),
      fetchScoped('goals'),
      fetchScoped('actions'),
      fetchScoped('dailyLogs'),
      fetchScoped('transactions'),
      fetchScoped('financeState'),
      fetchScoped('balanceAssessments'),
      fetchScoped('snapshots'),
      fetchScoped('auditRecords'),
      fetchScoped('aiRecommendations'),
      fetchScoped('alerts'),
    ]);

    const divisions: LifeDivision[] = divDocs.map((d: Record<string, unknown>) => {
      const id = d.id as LifeDivision['id'];
      const meta = DIVISION_META[id];
      return {
        id,
        userId,
        name: String(d.name || meta?.name || id),
        shortName: meta?.shortName || String(d.name || id),
        weight: Number(d.weight ?? meta?.defaultWeight ?? 0),
        description: String(d.description || meta?.description || ''),
        createdAt: toIsoString(d.createdAt),
        updatedAt: toIsoString(d.updatedAt),
      };
    });

    const kpis: KPIIndicator[] = kpiDocs.map((d: Record<string, unknown>) => ({
      id: String(d.id),
      userId,
      divisionId: d.divisionId as KPIIndicator['divisionId'],
      name: String(d.name),
      target: Number(d.target),
      actual: d.actual === null || d.actual === undefined ? null : Number(d.actual),
      unit: String(d.unit || ''),
      weight: Number(d.weight || 0),
      allowOverachievement: Boolean(d.allowOverachievement),
      period: String(d.period),
      evidence: String(d.evidence || ''),
      notes: String(d.notes || ''),
      createdAt: toIsoString(d.createdAt),
      updatedAt: toIsoString(d.updatedAt),
    }));

    const visions: LifeVision[] = visionDocs.map((d: Record<string, unknown>) => ({
      id: String(d.id),
      userId,
      category: d.category as LifeVision['category'],
      title: String(d.title),
      description: String(d.description),
      targetYear: Number(d.targetYear),
      priority: d.priority as LifeVision['priority'],
      progress: Number(d.progress || 0),
      linkedGoalIds: Array.isArray(d.linkedGoalIds) ? (d.linkedGoalIds as string[]) : [],
      createdAt: toIsoString(d.createdAt),
      updatedAt: toIsoString(d.updatedAt),
    }));

    const goals: StrategicGoal[] = goalDocs.map((d: Record<string, unknown>) => ({
      id: String(d.id),
      userId,
      level: d.level as StrategicGoal['level'],
      visionId: d.visionId ? String(d.visionId) : undefined,
      parentId: d.parentId ? String(d.parentId) : undefined,
      divisionId: d.divisionId as StrategicGoal['divisionId'],
      title: String(d.title),
      description: String(d.description || ''),
      startDate: String(d.startDate),
      targetDate: String(d.targetDate),
      baseline: Number(d.baseline || 0),
      targetValue: Number(d.targetValue || 100),
      actualValue: Number(d.actualValue || 0),
      unit: String(d.unit || '%'),
      priority: d.priority as StrategicGoal['priority'],
      status: d.status as StrategicGoal['status'],
      postponedCount: Number(d.postponedCount || 0),
      evidence: String(d.evidence || ''),
      dependencyIds: Array.isArray(d.dependencyIds) ? (d.dependencyIds as string[]) : [],
      createdAt: toIsoString(d.createdAt),
      updatedAt: toIsoString(d.updatedAt),
    }));

    const actions: ActionPlan[] = actionDocs.map((d: Record<string, unknown>) => ({
      id: String(d.id),
      userId,
      title: String(d.title),
      horizon: d.horizon as ActionPlan['horizon'],
      divisionId: d.divisionId as ActionPlan['divisionId'],
      kpiId: d.kpiId ? String(d.kpiId) : undefined,
      goalId: d.goalId ? String(d.goalId) : undefined,
      deadline: String(d.deadline),
      isTopPriority: Boolean(d.isTopPriority),
      status: d.status as ActionPlan['status'],
      notes: String(d.notes || ''),
      createdAt: toIsoString(d.createdAt),
      updatedAt: toIsoString(d.updatedAt),
    }));

    const dailyLogs: DailyLog[] = logDocs.map((d: Record<string, unknown>) => ({
      id: String(d.id),
      userId,
      date: String(d.date),
      time: String(d.time),
      divisionId: d.divisionId as DailyLog['divisionId'],
      category: String(d.category),
      title: String(d.title),
      numericValue:
        d.numericValue === null || d.numericValue === undefined ? null : Number(d.numericValue),
      unit: d.unit ? String(d.unit) : undefined,
      mood: Number(d.mood || 3),
      satisfaction: Number(d.satisfaction || 3),
      notes: String(d.notes || ''),
      photoThumbnail: sanitizePhotoThumbnail(d.photoThumbnail ? String(d.photoThumbnail) : undefined),
      createdAt: toIsoString(d.createdAt),
      updatedAt: toIsoString(d.updatedAt),
    }));

    const transactions: FinancialTransaction[] = txDocs.map((d: Record<string, unknown>) => ({
      id: String(d.id),
      userId,
      type: d.type as FinancialTransaction['type'],
      category: String(d.category),
      amount: Number(d.amount || 0),
      date: String(d.date),
      notes: String(d.notes || ''),
      dedupeKey: d.dedupeKey ? String(d.dedupeKey) : undefined,
      createdAt: toIsoString(d.createdAt),
      updatedAt: toIsoString(d.updatedAt),
    }));

    const rawFin = finStateDocs[0] as Record<string, unknown> | undefined;
    const financeState: FinancialBalanceSheet = rawFin
      ? {
          id: 'current',
          userId,
          emergencyFundCurrent: Number(rawFin.emergencyFundCurrent || 0),
          emergencyFundTarget: Number(rawFin.emergencyFundTarget || 0),
          assets: Array.isArray(rawFin.assets) ? (rawFin.assets as FinancialBalanceSheet['assets']) : [],
          liabilities: Array.isArray(rawFin.liabilities)
            ? (rawFin.liabilities as FinancialBalanceSheet['liabilities'])
            : [],
          financialGoals: Array.isArray(rawFin.financialGoals)
            ? (rawFin.financialGoals as FinancialBalanceSheet['financialGoals'])
            : [],
          customIncomeCategories: Array.isArray(rawFin.customIncomeCategories)
            ? (rawFin.customIncomeCategories as string[])
            : ['Gaji Utama', 'Freelance', 'Investasi'],
          customExpenseCategories: Array.isArray(rawFin.customExpenseCategories)
            ? (rawFin.customExpenseCategories as string[])
            : ['Kebutuhan Pokok', 'Tempat Tinggal', 'Kesehatan', 'Keluarga'],
          createdAt: toIsoString(rawFin.createdAt),
          updatedAt: toIsoString(rawFin.updatedAt),
        }
      : createEmptyWorkspaceState(userId, profile.displayName, profile.email).financeState;

    const balanceAssessments: LifeBalanceAssessment[] = balDocs.map((d: Record<string, unknown>) => ({
      id: String(d.id),
      userId,
      period: String(d.period),
      divisionId: d.divisionId as LifeBalanceAssessment['divisionId'],
      importance: Number(d.importance || 3),
      satisfaction: Number(d.satisfaction || 3),
      hoursPerWeek: Number(d.hoursPerWeek || 0),
      notes: String(d.notes || ''),
      createdAt: toIsoString(d.createdAt),
      updatedAt: toIsoString(d.updatedAt),
    }));

    const snapshots: MonthlySnapshot[] = snapDocs.map((d: Record<string, unknown>) => ({
      id: String(d.id),
      userId,
      period: String(d.period),
      locked: Boolean(d.locked),
      overallKpiScore:
        d.overallKpiScore === null || d.overallKpiScore === undefined
          ? null
          : Number(d.overallKpiScore),
      lifeBalanceScore:
        d.lifeBalanceScore === null || d.lifeBalanceScore === undefined
          ? null
          : Number(d.lifeBalanceScore),
      dataCoveragePercent: Number(d.dataCoveragePercent || 0),
      netWorth: Number(d.netWorth || 0),
      savingsRatio:
        d.savingsRatio === null || d.savingsRatio === undefined ? null : Number(d.savingsRatio),
      totalIncome: Number(d.totalIncome || 0),
      totalExpenses: Number(d.totalExpenses || 0),
      divisionScores: (d.divisionScores || {}) as MonthlySnapshot['divisionScores'],
      correctionCount: Number(d.correctionCount || 0),
      lastAuditRecordId: d.lastAuditRecordId ? String(d.lastAuditRecordId) : undefined,
      summaryNote: String(d.summaryNote || ''),
      createdAt: toIsoString(d.createdAt),
      updatedAt: toIsoString(d.updatedAt),
    }));

    const auditRecords: AuditRecord[] = auditDocs.map((d: Record<string, unknown>) => ({
      id: String(d.id),
      userId,
      snapshotId: String(d.snapshotId),
      fieldPath: String(d.fieldPath),
      oldValue: String(d.oldValue),
      newValue: String(d.newValue),
      reason: String(d.reason),
      createdAt: toIsoString(d.createdAt),
    }));

    const aiRecommendations: AIRecommendation[] = aiDocs.map((d: Record<string, unknown>) => ({
      id: String(d.id),
      userId,
      mode: d.mode as AIRecommendation['mode'],
      title: String(d.title),
      summary: String(d.summary),
      confidenceLevel: d.confidenceLevel as AIRecommendation['confidenceLevel'],
      facts: [],
      assumptions: [],
      items: Array.isArray(d.items) ? (d.items as AIRecommendation['items']) : [],
      createdAt: toIsoString(d.createdAt),
      updatedAt: toIsoString(d.updatedAt),
    }));

    const alertOverrides: Record<string, 'active' | 'acknowledged' | 'dismissed'> = {};
    for (const a of alertDocs as Array<Record<string, unknown>>) {
      if (a.id && (a.status === 'acknowledged' || a.status === 'dismissed' || a.status === 'active')) {
        alertOverrides[String(a.id)] = a.status;
      }
    }

    const base = createEmptyWorkspaceState(userId, profile.displayName, profile.email);
    return {
      ...base,
      profile,
      divisions: divisions.length > 0 ? divisions : base.divisions,
      kpis,
      visions,
      goals,
      actions,
      dailyLogs,
      transactions,
      financeState,
      balanceAssessments,
      snapshots,
      auditRecords,
      aiRecommendations,
      alertOverrides,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, userPath);
  }
}

interface PendingBatchOp {
  subcollection: string;
  docId: string;
  data: DocumentData;
  createOnly?: boolean;
}

async function fetchExistingCreatedAtMap(
  userId: string,
  subcollection: string
): Promise<Map<string, unknown>> {
  const map = new Map<string, unknown>();
  try {
    const q = query(collection(db, 'users', userId, subcollection), where('userId', '==', userId));
    const snap = await getDocs(q);
    for (const d of snap.docs) {
      map.set(d.id, d.data().createdAt);
    }
  } catch {
    // Empty subcollection or first sync
  }
  return map;
}

/**
 * Full, rule-compliant synchronization of ALL user collections to Cloud Firestore.
 * - Preserves existing `createdAt` timestamps to satisfy strict Firestore update rules.
 * - Never overwrites already-locked snapshots or append-only audit records.
 * - Commits safely in bounded batches (<= 350 writes per batch).
 */
export async function syncFullStateToFirestore(state: LifeOSState, userId: string): Promise<void> {
  // Step 1: Ensure root profile exists first (satisfies parent exists() check in firestore.rules)
  const profileRef = doc(db, 'users', userId);
  try {
    const existing = await getDoc(profileRef);
    const profilePayload = {
      userId,
      displayName: state.profile.displayName.slice(0, 120) || 'Pengguna LIFORA',
      email: (state.profile.email || '').slice(0, 200),
      currency: (state.profile.currency || 'IDR').slice(0, 12),
      theme: state.profile.theme,
      monthlyExpenseBudget: Math.max(0, Number(state.profile.monthlyExpenseBudget) || 0),
      emergencyFundTargetMonths: Math.min(60, Math.max(1, Number(state.profile.emergencyFundTargetMonths) || 6)),
      targetSavingsRatio: Math.min(100, Math.max(0, Number(state.profile.targetSavingsRatio) || 20)),
      createdAt: existing.exists() ? existing.data().createdAt : serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(profileRef, profilePayload);
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${userId}`);
  }

  // Step 2: Fetch existing createdAt timestamps per subcollection so updates strictly preserve createdAt
  const subcollections = [
    'divisions',
    'financeState',
    'kpis',
    'visions',
    'goals',
    'actions',
    'dailyLogs',
    'transactions',
    'balanceAssessments',
    'snapshots',
    'auditRecords',
    'aiRecommendations',
  ] as const;

  const existingMapsList = await Promise.all(
    subcollections.map((sub) => fetchExistingCreatedAtMap(userId, sub))
  );
  const existingMaps = new Map<string, Map<string, unknown>>();
  subcollections.forEach((sub, idx) => existingMaps.set(sub, existingMapsList[idx]));

  const ops: PendingBatchOp[] = [];

  for (const div of state.divisions) {
    ops.push({
      subcollection: 'divisions',
      docId: div.id,
      data: {
        id: div.id,
        userId,
        name: div.name.slice(0, 100),
        weight: div.weight,
        description: (div.description || '').slice(0, 300),
      },
    });
  }

  ops.push({
    subcollection: 'financeState',
    docId: 'current',
    data: {
      id: 'current',
      userId,
      emergencyFundCurrent: Math.max(0, state.financeState.emergencyFundCurrent),
      emergencyFundTarget: Math.max(0, state.financeState.emergencyFundTarget),
      assets: state.financeState.assets.slice(0, 50),
      liabilities: state.financeState.liabilities.slice(0, 50),
      financialGoals: state.financeState.financialGoals.slice(0, 30),
      customIncomeCategories: state.financeState.customIncomeCategories.slice(0, 30),
      customExpenseCategories: state.financeState.customExpenseCategories.slice(0, 40),
    },
  });

  for (const k of state.kpis) {
    if (!k.id || !k.target || k.target <= 0) continue;
    ops.push({
      subcollection: 'kpis',
      docId: k.id,
      data: {
        id: k.id,
        userId,
        divisionId: k.divisionId,
        name: k.name.slice(0, 160),
        target: k.target,
        actual: k.actual,
        unit: (k.unit || 'unit').slice(0, 40),
        weight: k.weight,
        allowOverachievement: Boolean(k.allowOverachievement),
        period: k.period,
        evidence: (k.evidence || '').slice(0, 500),
        notes: (k.notes || '').slice(0, 1000),
      },
    });
  }

  for (const v of state.visions) {
    ops.push({
      subcollection: 'visions',
      docId: v.id,
      data: {
        id: v.id,
        userId,
        category: v.category,
        title: v.title.slice(0, 160),
        description: (v.description || v.title).slice(0, 2000),
        targetYear: Math.min(2060, Math.max(2024, Number(v.targetYear) || 2035)),
        priority: v.priority,
        progress: Math.min(100, Math.max(0, Number(v.progress) || 0)),
        linkedGoalIds: (v.linkedGoalIds || []).slice(0, 30),
      },
    });
  }

  for (const g of state.goals) {
    ops.push({
      subcollection: 'goals',
      docId: g.id,
      data: {
        id: g.id,
        userId,
        level: g.level,
        visionId: g.visionId || null,
        parentId: g.parentId || null,
        divisionId: g.divisionId,
        title: g.title.slice(0, 180),
        description: (g.description || '').slice(0, 1500),
        startDate: g.startDate,
        targetDate: g.targetDate,
        baseline: g.baseline,
        targetValue: g.targetValue,
        actualValue: g.actualValue,
        unit: (g.unit || '%').slice(0, 40),
        priority: g.priority,
        status: g.status,
        postponedCount: Math.min(100, Math.max(0, Number(g.postponedCount) || 0)),
        evidence: (g.evidence || '').slice(0, 600),
        dependencyIds: (g.dependencyIds || []).slice(0, 20),
      },
    });
  }

  for (const a of state.actions) {
    ops.push({
      subcollection: 'actions',
      docId: a.id,
      data: {
        id: a.id,
        userId,
        title: a.title.slice(0, 200),
        horizon: a.horizon,
        divisionId: a.divisionId,
        kpiId: a.kpiId || null,
        goalId: a.goalId || null,
        deadline: a.deadline,
        isTopPriority: Boolean(a.isTopPriority),
        status: a.status,
        notes: (a.notes || '').slice(0, 1000),
      },
    });
  }

  for (const l of state.dailyLogs) {
    ops.push({
      subcollection: 'dailyLogs',
      docId: l.id,
      data: {
        id: l.id,
        userId,
        date: l.date,
        time: l.time,
        divisionId: l.divisionId,
        category: l.category.slice(0, 80),
        title: l.title.slice(0, 180),
        numericValue: l.numericValue ?? null,
        unit: l.unit ? l.unit.slice(0, 40) : null,
        mood: Math.min(5, Math.max(1, Number(l.mood) || 3)),
        satisfaction: Math.min(5, Math.max(1, Number(l.satisfaction) || 3)),
        notes: (l.notes || '').slice(0, 1200),
        photoThumbnail: sanitizePhotoThumbnail(l.photoThumbnail) || null,
      },
    });
  }

  for (const tx of state.transactions) {
    if (!Number.isFinite(tx.amount) || tx.amount <= 0) continue;
    ops.push({
      subcollection: 'transactions',
      docId: tx.id,
      data: {
        id: tx.id,
        userId,
        type: tx.type,
        category: tx.category.slice(0, 80),
        amount: tx.amount,
        date: tx.date,
        notes: (tx.notes || '').slice(0, 500),
        dedupeKey: tx.dedupeKey ? tx.dedupeKey.slice(0, 160) : null,
      },
    });
  }

  for (const b of state.balanceAssessments) {
    ops.push({
      subcollection: 'balanceAssessments',
      docId: b.id,
      data: {
        id: b.id,
        userId,
        period: b.period,
        divisionId: b.divisionId,
        importance: Math.min(5, Math.max(1, Number(b.importance) || 3)),
        satisfaction: Math.min(5, Math.max(1, Number(b.satisfaction) || 3)),
        hoursPerWeek: Math.min(168, Math.max(0, Number(b.hoursPerWeek) || 0)),
        notes: (b.notes || '').slice(0, 600),
      },
    });
  }

  // Immutable snapshots: create-only during full sync (updates MUST go through atomic audited correction)
  for (const s of state.snapshots) {
    if (s.correctionCount !== 0) continue;
    ops.push({
      subcollection: 'snapshots',
      docId: s.period,
      createOnly: true,
      data: {
        id: s.period,
        userId,
        period: s.period,
        locked: true,
        overallKpiScore: s.overallKpiScore,
        lifeBalanceScore: s.lifeBalanceScore,
        dataCoveragePercent: s.dataCoveragePercent,
        netWorth: s.netWorth,
        savingsRatio: s.savingsRatio,
        totalIncome: s.totalIncome,
        totalExpenses: s.totalExpenses,
        divisionScores: s.divisionScores,
        correctionCount: 0,
        summaryNote: (s.summaryNote || '').slice(0, 1500),
      },
    });
  }

  // Append-only audit records: create-only
  for (const r of state.auditRecords) {
    ops.push({
      subcollection: 'auditRecords',
      docId: r.id,
      createOnly: true,
      data: {
        id: r.id,
        userId,
        snapshotId: r.snapshotId,
        fieldPath: r.fieldPath.slice(0, 120),
        oldValue: r.oldValue.slice(0, 500),
        newValue: r.newValue.slice(0, 500),
        reason: r.reason.slice(0, 600),
      },
    });
  }

  for (const rec of state.aiRecommendations.slice(0, 20)) {
    ops.push({
      subcollection: 'aiRecommendations',
      docId: rec.id,
      data: {
        id: rec.id,
        userId,
        mode: rec.mode,
        title: rec.title.slice(0, 200),
        summary: rec.summary.slice(0, 4000),
        confidenceLevel: rec.confidenceLevel,
        items: rec.items.slice(0, 20),
      },
    });
  }

  // Step 3: Commit in safe chunks of <= 350 operations
  const CHUNK_SIZE = 350;
  for (let i = 0; i < ops.length; i += CHUNK_SIZE) {
    const chunk = ops.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    let writesInBatch = 0;

    for (const op of chunk) {
      const existingMap = existingMaps.get(op.subcollection);
      const existingCreatedAt = existingMap?.get(op.docId);
      if (op.createOnly && existingCreatedAt !== undefined) {
        continue;
      }

      const ref = doc(db, 'users', userId, op.subcollection, op.docId);
      if (op.subcollection === 'auditRecords') {
        batch.set(ref, {
          ...op.data,
          createdAt: serverTimestamp(),
        });
      } else {
        batch.set(ref, {
          ...op.data,
          createdAt: existingCreatedAt !== undefined ? existingCreatedAt : serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      writesInBatch++;
    }

    if (writesInBatch > 0) {
      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${userId}/batch_${i}`);
      }
    }
  }
}

export async function syncSnapshotCorrectionAtomic(
  userId: string,
  updatedSnapshot: MonthlySnapshot,
  auditRecord: AuditRecord
): Promise<void> {
  const path = `users/${userId}/snapshots/${updatedSnapshot.period}`;
  try {
    const snapRef = doc(db, 'users', userId, 'snapshots', updatedSnapshot.period);
    const existingSnap = await getDoc(snapRef);
    const batch = writeBatch(db);
    const auditRef = doc(db, 'users', userId, 'auditRecords', auditRecord.id);

    batch.set(auditRef, {
      id: auditRecord.id,
      userId,
      snapshotId: auditRecord.snapshotId,
      fieldPath: auditRecord.fieldPath.slice(0, 120),
      oldValue: auditRecord.oldValue.slice(0, 500),
      newValue: auditRecord.newValue.slice(0, 500),
      reason: auditRecord.reason.slice(0, 600),
      createdAt: serverTimestamp(),
    });

    if (existingSnap.exists()) {
      batch.set(snapRef, {
        ...existingSnap.data(),
        overallKpiScore: updatedSnapshot.overallKpiScore,
        lifeBalanceScore: updatedSnapshot.lifeBalanceScore,
        netWorth: updatedSnapshot.netWorth,
        savingsRatio: updatedSnapshot.savingsRatio,
        totalIncome: updatedSnapshot.totalIncome,
        totalExpenses: updatedSnapshot.totalExpenses,
        divisionScores: updatedSnapshot.divisionScores,
        summaryNote: updatedSnapshot.summaryNote.slice(0, 1500),
        correctionCount: updatedSnapshot.correctionCount,
        lastAuditRecordId: auditRecord.id,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function persistSingleDocToFirestore(
  userId: string,
  subcollection: string,
  docId: string,
  payload: Record<string, unknown>
): Promise<void> {
  const path = `users/${userId}/${subcollection}/${docId}`;
  try {
    const ref = doc(db, 'users', userId, subcollection, docId);
    const existing = await getDoc(ref);
    await setDoc(ref, {
      ...payload,
      userId,
      createdAt: existing.exists() ? existing.data().createdAt : serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function deleteSingleDocFromFirestore(
  userId: string,
  subcollection: string,
  docId: string
): Promise<void> {
  const path = `users/${userId}/${subcollection}/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, subcollection, docId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

const STANDARD_DELETABLE_SUBCOLLECTIONS = [
  'divisions',
  'kpis',
  'visions',
  'goals',
  'actions',
  'dailyLogs',
  'transactions',
  'financeState',
  'balanceAssessments',
  'aiRecommendations',
  'alerts',
] as const;

const POST_PROFILE_SUBCOLLECTIONS = ['snapshots', 'auditRecords'] as const;

/**
 * Deletes all Firestore documents belonging to the authenticated user during account deletion.
 * Deletes standard subcollections + root profile doc first, then locked historical subcollections
 * (which firestore.rules allows deleting strictly after /users/{uid} has been removed).
 */
export async function deleteAllUserDataFromFirestore(userId: string): Promise<{
  deletedDocuments: number;
  retainedCollections: string[];
}> {
  let deletedDocuments = 0;
  const retainedCollections: string[] = [];

  const collectRefs = async (subcollection: string) => {
    const q = query(collection(db, 'users', userId, subcollection), where('userId', '==', userId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.ref);
  };

  const commitDeletes = async (refs: Array<ReturnType<typeof doc>>) => {
    const CHUNK = 350;
    for (let i = 0; i < refs.length; i += CHUNK) {
      const batch = writeBatch(db);
      for (const ref of refs.slice(i, i + CHUNK)) {
        batch.delete(ref);
      }
      await batch.commit();
      deletedDocuments += Math.min(CHUNK, refs.length - i);
    }
  };

  // 1. Delete all 11 standard subcollections
  for (const sub of STANDARD_DELETABLE_SUBCOLLECTIONS) {
    const refs = await collectRefs(sub);
    if (refs.length > 0) {
      await commitDeletes(refs);
    }
  }

  // 2. Delete the root user profile document
  const profileRef = doc(db, 'users', userId);
  const profileSnap = await getDoc(profileRef);
  if (profileSnap.exists()) {
    await deleteDoc(profileRef);
    deletedDocuments += 1;
  }

  // 3. Delete historical snapshots & auditRecords now that /users/{uid} no longer exists
  for (const sub of POST_PROFILE_SUBCOLLECTIONS) {
    try {
      const refs = await collectRefs(sub);
      if (refs.length > 0) {
        await commitDeletes(refs);
      }
    } catch {
      retainedCollections.push(sub);
    }
  }

  return { deletedDocuments, retainedCollections };
}

