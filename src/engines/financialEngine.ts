import type { FinancialBalanceSheet, FinancialTransaction } from '../types/lifeos';
import { round2 } from './kpiEngine';

export type FinancialReportScope = 'monthly' | 'quarterly' | 'annual' | 'all';

export interface CategoryBreakdown {
  category: string;
  amount: number;
  sharePercent: number;
}

export interface FinancialSummary {
  scope: FinancialReportScope;
  periodLabel: string;
  totalIncome: number;
  totalExpenses: number;
  totalSavingsFlow: number;
  totalDebtPayments: number;
  netCashFlow: number;
  savingsRatio: number | null; // %
  totalAssets: number;
  totalLiabilities: number;
  netWorth: number;
  emergencyFundCurrent: number;
  emergencyFundTarget: number;
  emergencyFundProgressPercent: number;
  financialGoalTotalTarget: number;
  financialGoalTotalCurrent: number;
  financialGoalProgressPercent: number;
  incomeByCategory: CategoryBreakdown[];
  expenseByCategory: CategoryBreakdown[];
  transactionCount: number;
}

export function getQuarterFromPeriod(period: string): { year: string; quarter: number } {
  const [year, mStr] = period.split('-');
  const month = Number(mStr) || 1;
  const quarter = Math.ceil(month / 3);
  return { year, quarter };
}

export function filterTransactionsByScope(
  transactions: FinancialTransaction[],
  activePeriod: string,
  scope: FinancialReportScope
): { filtered: FinancialTransaction[]; periodLabel: string } {
  // Deduplicate by ID first
  const seen = new Set<string>();
  const unique = transactions.filter((tx) => {
    if (seen.has(tx.id)) return false;
    seen.add(tx.id);
    return true;
  });

  if (scope === 'all') {
    return { filtered: unique, periodLabel: 'Semua Periode' };
  }

  const [year] = activePeriod.split('-');

  if (scope === 'monthly') {
    return {
      filtered: unique.filter((t) => t.date.startsWith(activePeriod)),
      periodLabel: activePeriod,
    };
  }

  if (scope === 'quarterly') {
    const { quarter } = getQuarterFromPeriod(activePeriod);
    const startMonth = (quarter - 1) * 3 + 1;
    const endMonth = quarter * 3;
    return {
      filtered: unique.filter((t) => {
        if (!t.date.startsWith(`${year}-`)) return false;
        const m = Number(t.date.slice(5, 7));
        return m >= startMonth && m <= endMonth;
      }),
      periodLabel: `${year} Q${quarter}`,
    };
  }

  // Annual
  return {
    filtered: unique.filter((t) => t.date.startsWith(`${year}-`)),
    periodLabel: `Tahun ${year}`,
  };
}

export function computeFinancialSummary(
  transactions: FinancialTransaction[],
  balanceSheet: FinancialBalanceSheet,
  activePeriod: string,
  scope: FinancialReportScope = 'monthly'
): FinancialSummary {
  const { filtered, periodLabel } = filterTransactionsByScope(transactions, activePeriod, scope);

  let totalIncome = 0;
  let totalExpenses = 0;
  let totalSavingsFlow = 0;
  let totalDebtPayments = 0;

  const incomeMap = new Map<string, number>();
  const expenseMap = new Map<string, number>();

  for (const tx of filtered) {
    const amt = Math.max(0, Number(tx.amount) || 0);
    if (tx.type === 'income') {
      totalIncome += amt;
      incomeMap.set(tx.category, (incomeMap.get(tx.category) || 0) + amt);
    } else if (tx.type === 'expense') {
      totalExpenses += amt;
      expenseMap.set(tx.category, (expenseMap.get(tx.category) || 0) + amt);
    } else if (tx.type === 'saving') {
      totalSavingsFlow += amt;
    } else if (tx.type === 'debt_payment') {
      totalDebtPayments += amt;
      expenseMap.set(`Cicilan: ${tx.category}`, (expenseMap.get(`Cicilan: ${tx.category}`) || 0) + amt);
    }
  }

  const netCashFlow = round2(totalIncome - totalExpenses - totalDebtPayments);
  const effectiveSaved = totalSavingsFlow > 0 ? totalSavingsFlow : Math.max(0, netCashFlow);
  const savingsRatio = totalIncome > 0 ? round2((effectiveSaved / totalIncome) * 100) : null;

  const totalAssets = round2(
    balanceSheet.assets.reduce((acc, a) => acc + Math.max(0, Number(a.value) || 0), 0) +
      Math.max(0, Number(balanceSheet.emergencyFundCurrent) || 0)
  );
  const totalLiabilities = round2(
    balanceSheet.liabilities.reduce((acc, l) => acc + Math.max(0, Number(l.balance) || 0), 0)
  );
  const netWorth = round2(totalAssets - totalLiabilities);

  const emergencyFundProgressPercent =
    balanceSheet.emergencyFundTarget > 0
      ? round2(
          Math.min(100, (balanceSheet.emergencyFundCurrent / balanceSheet.emergencyFundTarget) * 100)
        )
      : 0;

  const financialGoalTotalTarget = round2(
    balanceSheet.financialGoals.reduce((acc, g) => acc + Math.max(0, g.targetAmount), 0)
  );
  const financialGoalTotalCurrent = round2(
    balanceSheet.financialGoals.reduce((acc, g) => acc + Math.max(0, g.currentAmount), 0)
  );
  const financialGoalProgressPercent =
    financialGoalTotalTarget > 0
      ? round2(Math.min(100, (financialGoalTotalCurrent / financialGoalTotalTarget) * 100))
      : 0;

  const incomeByCategory: CategoryBreakdown[] = Array.from(incomeMap.entries())
    .map(([category, amount]) => ({
      category,
      amount: round2(amount),
      sharePercent: totalIncome > 0 ? round2((amount / totalIncome) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  const totalOutflow = totalExpenses + totalDebtPayments;
  const expenseByCategory: CategoryBreakdown[] = Array.from(expenseMap.entries())
    .map(([category, amount]) => ({
      category,
      amount: round2(amount),
      sharePercent: totalOutflow > 0 ? round2((amount / totalOutflow) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  return {
    scope,
    periodLabel,
    totalIncome: round2(totalIncome),
    totalExpenses: round2(totalExpenses),
    totalSavingsFlow: round2(totalSavingsFlow),
    totalDebtPayments: round2(totalDebtPayments),
    netCashFlow,
    savingsRatio,
    totalAssets,
    totalLiabilities,
    netWorth,
    emergencyFundCurrent: balanceSheet.emergencyFundCurrent,
    emergencyFundTarget: balanceSheet.emergencyFundTarget,
    emergencyFundProgressPercent,
    financialGoalTotalTarget,
    financialGoalTotalCurrent,
    financialGoalProgressPercent,
    incomeByCategory,
    expenseByCategory,
    transactionCount: filtered.length,
  };
}

export function buildTransactionDedupeKey(
  type: FinancialTransaction['type'],
  category: string,
  amount: number,
  date: string,
  notes: string
): string {
  return `${type}|${category.trim().toLowerCase()}|${Math.round(amount)}|${date}|${notes.trim().toLowerCase().slice(0, 40)}`;
}

export function formatIDR(amount: number, compact = false): string {
  if (compact) {
    const abs = Math.abs(amount);
    const sign = amount < 0 ? '-' : '';
    if (abs >= 1_000_000_000) return `${sign}Rp ${(abs / 1_000_000_000).toFixed(2)} M`;
    if (abs >= 1_000_000) return `${sign}Rp ${(abs / 1_000_000).toFixed(1)} jt`;
    if (abs >= 1_000) return `${sign}Rp ${(abs / 1_000).toFixed(0)} rb`;
  }
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}
