import type {
  AuditRecord,
  DivisionId,
  LifeOSState,
  MonthlySnapshot,
} from '../types/lifeos';
import { evaluateOverallLifeKpi } from './kpiEngine';
import { analyzeLifeBalance } from './lifeBalanceEngine';
import { computeFinancialSummary } from './financialEngine';

export interface SnapshotCreationResult {
  success: boolean;
  snapshot?: MonthlySnapshot;
  error?: string;
}

export function createMonthlySnapshot(
  state: LifeOSState,
  period: string,
  summaryNote = ''
): SnapshotCreationResult {
  // Prevent duplicate final monthly submission
  const alreadyExists = state.snapshots.some((s) => s.period === period);
  if (alreadyExists) {
    return {
      success: false,
      error: `Snapshot final untuk periode ${period} sudah dikunci. Gunakan alur Koreksi Historis beraudit untuk mengubah data historis.`,
    };
  }

  const kpiEval = evaluateOverallLifeKpi(state.divisions, state.kpis, period, state.snapshots);
  const balance = analyzeLifeBalance(state.divisions, state.balanceAssessments, period);
  const finance = computeFinancialSummary(
    state.transactions,
    state.financeState,
    period,
    'monthly'
  );

  const divisionScores = {} as Record<DivisionId, number | null>;
  for (const d of kpiEval.divisions) {
    divisionScores[d.divisionId] = d.score;
  }

  const now = new Date().toISOString();
  const snapshot: MonthlySnapshot = {
    id: period,
    userId: state.profile.userId,
    period,
    locked: true,
    overallKpiScore: kpiEval.overallScore,
    lifeBalanceScore: balance.lifeBalanceScore,
    dataCoveragePercent: kpiEval.dataCoveragePercent,
    netWorth: finance.netWorth,
    savingsRatio: finance.savingsRatio,
    totalIncome: finance.totalIncome,
    totalExpenses: finance.totalExpenses,
    divisionScores,
    correctionCount: 0,
    summaryNote: summaryNote.trim(),
    createdAt: now,
    updatedAt: now,
  };

  return { success: true, snapshot };
}

export interface SnapshotCorrectionResult {
  success: boolean;
  updatedSnapshot?: MonthlySnapshot;
  auditRecord?: AuditRecord;
  error?: string;
}

export function correctLockedSnapshot(
  snapshot: MonthlySnapshot,
  fieldPath: 'overallKpiScore' | 'lifeBalanceScore' | 'totalIncome' | 'totalExpenses' | 'netWorth' | 'summaryNote',
  newValue: number | string,
  reason: string
): SnapshotCorrectionResult {
  const cleanReason = reason.trim();
  if (cleanReason.length < 5) {
    return {
      success: false,
      error: 'Alasan koreksi wajib diisi minimal 5 karakter untuk rekam audit.',
    };
  }

  const oldVal = snapshot[fieldPath];
  const now = new Date().toISOString();
  const auditId = `audit-${snapshot.period}-${Date.now()}`;

  const auditRecord: AuditRecord = {
    id: auditId,
    userId: snapshot.userId,
    snapshotId: snapshot.period,
    fieldPath,
    oldValue: String(oldVal ?? 'null'),
    newValue: String(newValue),
    reason: cleanReason,
    createdAt: now,
  };

  const updatedSnapshot: MonthlySnapshot = {
    ...snapshot,
    [fieldPath]: newValue,
    correctionCount: snapshot.correctionCount + 1,
    lastAuditRecordId: auditId,
    updatedAt: now,
  };

  return { success: true, updatedSnapshot, auditRecord };
}

export function exportLifeDataToJSON(state: LifeOSState): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      application: 'PERSONAL LIFE OS',
      version: '1.0',
      data: state,
    },
    null,
    2
  );
}

export function exportSnapshotsAndTransactionsToCSV(state: LifeOSState): string {
  const lines: string[] = [];
  lines.push('SECTION,PERIOD_OR_DATE,CATEGORY_OR_METRIC,VALUE,EXTRA_INFO');

  for (const s of [...state.snapshots].sort((a, b) => a.period.localeCompare(b.period))) {
    lines.push(
      `SNAPSHOT,${s.period},Overall KPI,${s.overallKpiScore ?? 'NOT_ASSESSED'},"Coverage ${s.dataCoveragePercent}% | Balance ${s.lifeBalanceScore ?? 'N/A'}"`
    );
    lines.push(
      `SNAPSHOT,${s.period},Net Worth,${s.netWorth},"Income ${s.totalIncome} | Expense ${s.totalExpenses} | SavingsRatio ${s.savingsRatio ?? 'N/A'}%"`
    );
  }

  for (const tx of state.transactions) {
    const safeNotes = (tx.notes || '').replace(/"/g, '""');
    lines.push(`TRANSACTION,${tx.date},"${tx.type}:${tx.category}",${tx.amount},"${safeNotes}"`);
  }

  for (const log of state.dailyLogs) {
    const safeTitle = (log.title || '').replace(/"/g, '""');
    lines.push(
      `DAILY_LOG,${log.date},"${log.divisionId}:${log.category}",${log.numericValue ?? ''},"${safeTitle} | Mood ${log.mood}/5 | Sat ${log.satisfaction}/5"`
    );
  }

  return lines.join('\n');
}
