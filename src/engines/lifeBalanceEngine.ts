import type { DivisionId, LifeBalanceAssessment, LifeDivision } from '../types/lifeos';
import { round2 } from './kpiEngine';

export type GapCategory = 'high_priority' | 'needs_attention' | 'stable';

export interface DivisionBalanceAnalysis {
  divisionId: DivisionId;
  divisionName: string;
  shortName: string;
  importance: number;
  satisfaction: number;
  hoursPerWeek: number;
  timeSharePercent: number;
  priorityGap: number;
  category: GapCategory;
  categoryLabel: string;
  isExcessiveAttention: boolean;
  isUnderAttended: boolean;
  notes: string;
}

export interface LifeBalanceSummary {
  period: string;
  lifeBalanceScore: number | null; // 0-100
  totalTrackedHours: number;
  assessedCount: number;
  items: DivisionBalanceAnalysis[];
  highPriorityAreas: DivisionBalanceAnalysis[];
  needsAttentionAreas: DivisionBalanceAnalysis[];
  stableAreas: DivisionBalanceAnalysis[];
  excessiveAttentionAreas: DivisionBalanceAnalysis[];
  underAttendedImportantAreas: DivisionBalanceAnalysis[];
}

export function calculatePriorityGap(importance: number, satisfaction: number): number {
  const imp = Math.min(5, Math.max(1, Math.round(importance)));
  const sat = Math.min(5, Math.max(1, Math.round(satisfaction)));
  return imp * (6 - sat);
}

export function classifyPriorityGap(gap: number): { category: GapCategory; label: string } {
  if (gap >= 16) {
    return { category: 'high_priority', label: 'Prioritas Tinggi' };
  }
  if (gap >= 9) {
    return { category: 'needs_attention', label: 'Perlu Perhatian' };
  }
  return { category: 'stable', label: 'Relatif Stabil' };
}

export function analyzeLifeBalance(
  divisions: LifeDivision[],
  assessments: LifeBalanceAssessment[],
  period: string
): LifeBalanceSummary {
  const periodItems = assessments.filter((a) => a.period === period);
  const byDivision = new Map<DivisionId, LifeBalanceAssessment>();
  for (const a of periodItems) {
    byDivision.set(a.divisionId, a);
  }

  const totalTrackedHours = round2(
    Array.from(byDivision.values()).reduce((sum, a) => sum + Math.max(0, a.hoursPerWeek), 0)
  );

  const items: DivisionBalanceAnalysis[] = [];
  let weightedSatisfactionSum = 0;
  let maxWeightedSum = 0;

  for (const div of divisions) {
    const assessment = byDivision.get(div.id);
    if (!assessment) continue;

    const importance = Math.min(5, Math.max(1, assessment.importance));
    const satisfaction = Math.min(5, Math.max(1, assessment.satisfaction));
    const hoursPerWeek = Math.max(0, assessment.hoursPerWeek);
    const priorityGap = calculatePriorityGap(importance, satisfaction);
    const { category, label } = classifyPriorityGap(priorityGap);
    const timeSharePercent =
      totalTrackedHours > 0 ? round2((hoursPerWeek / totalTrackedHours) * 100) : 0;

    weightedSatisfactionSum += importance * satisfaction;
    maxWeightedSum += importance * 5;

    // Excessive attention: disproportionate time share relative to lower importance, or >55% time concentrated
    const isExcessiveAttention =
      (timeSharePercent >= 50 && priorityGap <= 8) ||
      (timeSharePercent >= 35 && importance <= 3 && priorityGap <= 8);

    // Important area receiving insufficient attention
    const isUnderAttended =
      importance >= 4 && (priorityGap >= 12 || (hoursPerWeek < 3 && satisfaction <= 3));

    items.push({
      divisionId: div.id,
      divisionName: div.name,
      shortName: div.shortName,
      importance,
      satisfaction,
      hoursPerWeek,
      timeSharePercent,
      priorityGap,
      category,
      categoryLabel: label,
      isExcessiveAttention,
      isUnderAttended,
      notes: assessment.notes || '',
    });
  }

  // Sort by highest priority gap first for actionable reflection
  const sorted = [...items].sort((a, b) => b.priorityGap - a.priorityGap);

  const lifeBalanceScore =
    maxWeightedSum > 0 ? round2((weightedSatisfactionSum / maxWeightedSum) * 100) : null;

  return {
    period,
    lifeBalanceScore,
    totalTrackedHours,
    assessedCount: items.length,
    items: sorted,
    highPriorityAreas: sorted.filter((i) => i.category === 'high_priority'),
    needsAttentionAreas: sorted.filter((i) => i.category === 'needs_attention'),
    stableAreas: sorted.filter((i) => i.category === 'stable'),
    excessiveAttentionAreas: sorted.filter((i) => i.isExcessiveAttention),
    underAttendedImportantAreas: sorted.filter((i) => i.isUnderAttended),
  };
}
