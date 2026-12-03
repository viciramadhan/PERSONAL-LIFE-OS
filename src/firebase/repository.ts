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
  type Timestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './client';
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
import { createSampleWorkspaceState, DIVISION_META } from '../data/defaultData';

const LOCAL_STORAGE_KEY = 'personal_life_os_state_v1';

function toIsoString(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object' && 'toDate' in value) {
    return (value as Timestamp).toDate().toISOString();
  }
  return new Date().toISOString();
}

export function loadLocalState(): LifeOSState {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LifeOSState;
      if (parsed && parsed.profile && Array.isArray(parsed.divisions)) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Gagal membaca cache lokal, menggunakan data contoh awal:', err);
  }
  return createSampleWorkspaceState();
}

export function saveLocalState(state: LifeOSState): void {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Gagal menyimpan ke localStorage:', err);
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
      displayName: String(p.displayName || fallbackName || 'Pengguna Life OS'),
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
      photoThumbnail: d.photoThumbnail ? String(d.photoThumbnail) : undefined,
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
      : createSampleWorkspaceState(userId, profile.displayName, profile.email).financeState;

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

    const base = createSampleWorkspaceState(userId, profile.displayName, profile.email);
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

export async function syncFullStateToFirestore(state: LifeOSState, userId: string): Promise<void> {
  // Step 1: Ensure root profile exists first (satisfies parent exists() check in rules)
  const profileRef = doc(db, 'users', userId);
  try {
    const existing = await getDoc(profileRef);
    const profilePayload = {
      userId,
      displayName: state.profile.displayName.slice(0, 120) || 'Pengguna Life OS',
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

  // Step 2: Sync divisions & financeState cleanly in small batches
  const batch = writeBatch(db);
  for (const div of state.divisions) {
    const ref = doc(db, 'users', userId, 'divisions', div.id);
    batch.set(ref, {
      id: div.id,
      userId,
      name: div.name.slice(0, 100),
      weight: div.weight,
      description: (div.description || '').slice(0, 300),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  const finRef = doc(db, 'users', userId, 'financeState', 'current');
  batch.set(finRef, {
    id: 'current',
    userId,
    emergencyFundCurrent: Math.max(0, state.financeState.emergencyFundCurrent),
    emergencyFundTarget: Math.max(0, state.financeState.emergencyFundTarget),
    assets: state.financeState.assets.slice(0, 50),
    liabilities: state.financeState.liabilities.slice(0, 50),
    financialGoals: state.financeState.financialGoals.slice(0, 30),
    customIncomeCategories: state.financeState.customIncomeCategories.slice(0, 30),
    customExpenseCategories: state.financeState.customExpenseCategories.slice(0, 40),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${userId}/divisions`);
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
