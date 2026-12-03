import type { DivisionId, KPIIndicator, LifeDivision, MonthlySnapshot } from '../types/lifeos';

export interface WeightValidationResult {
  valid: boolean;
  total: number;
  errors: string[];
}

export interface IndicatorEvaluation {
  indicatorId: string;
  divisionId: DivisionId;
  name: string;
  target: number;
  actual: number | null;
  unit: string;
  weight: number;
  allowOverachievement: boolean;
  status: 'ASSESSED' | 'NOT_ASSESSED' | 'INVALID';
  rawAchievement: number | null;
  score: number | null;
}

export interface DivisionEvaluation {
  divisionId: DivisionId;
  name: string;
  shortName: string;
  weight: number;
  status: 'ASSESSED' | 'NOT_ASSESSED';
  score: number | null;
  previousScore: number | null;
  delta: number | null;
  trend: 'up' | 'down' | 'stable' | 'untracked';
  measuredCount: number;
  totalCount: number;
  dataCoveragePercent: number;
  weightCoveragePercent: number;
  indicatorWeightValid: boolean;
  indicatorWeightTotal: number;
  indicators: IndicatorEvaluation[];
  statusLabel: string;
}

export interface OverallKpiEvaluation {
  period: string;
  status: 'ASSESSED' | 'NOT_ASSESSED';
  overallScore: number | null;
  previousOverallScore: number | null;
  delta: number | null;
  dataCoveragePercent: number;
  measuredIndicatorsCount: number;
  totalIndicatorsCount: number;
  assessedDivisionsCount: number;
  totalDivisionsCount: number;
  divisionWeightValidation: WeightValidationResult;
  indicatorWeightErrors: Record<string, string[]>;
  divisions: DivisionEvaluation[];
}

const EPSILON = 0.01;

export function round2(val: number): number {
  return Math.round(val * 100) / 100;
}

export function validateDivisionWeights(divisions: LifeDivision[]): WeightValidationResult {
  const errors: string[] = [];
  const seen = new Set<string>();
  let total = 0;

  if (divisions.length === 0) {
    return { valid: false, total: 0, errors: ['Minimal harus ada 1 divisi kehidupan.'] };
  }

  for (const div of divisions) {
    if (seen.has(div.id)) {
      errors.push(`Duplikasi divisi terdeteksi: ${div.id}.`);
      continue;
    }
    seen.add(div.id);
    if (!Number.isFinite(div.weight) || div.weight < 0 || div.weight > 100) {
      errors.push(`Bobot divisi "${div.name}" harus berada di antara 0% dan 100%.`);
    } else {
      total += div.weight;
    }
  }

  total = round2(total);
  if (Math.abs(total - 100) > EPSILON) {
    errors.push(`Total bobot seluruh divisi harus tepat 100% (saat ini ${total}%).`);
  }

  return {
    valid: errors.length === 0,
    total,
    errors,
  };
}

export function validateIndicatorWeights(
  indicators: KPIIndicator[],
  divisionId: DivisionId,
  period: string
): WeightValidationResult {
  const errors: string[] = [];
  const seen = new Set<string>();
  const scoped = indicators.filter((k) => k.divisionId === divisionId && k.period === period);

  if (scoped.length === 0) {
    return { valid: true, total: 0, errors: [] };
  }

  let total = 0;
  for (const ind of scoped) {
    if (seen.has(ind.id)) {
      errors.push(`Duplikasi indikator terdeteksi: ${ind.name}.`);
      continue;
    }
    seen.add(ind.id);
    if (!Number.isFinite(ind.weight) || ind.weight < 0 || ind.weight > 100) {
      errors.push(`Bobot indikator "${ind.name}" tidak valid (${ind.weight}%).`);
    } else {
      total += ind.weight;
    }
    if (!Number.isFinite(ind.target) || ind.target <= 0) {
      errors.push(`Target indikator "${ind.name}" harus lebih besar dari 0.`);
    }
    if (ind.actual !== null && (!Number.isFinite(ind.actual) || ind.actual < 0)) {
      errors.push(`Nilai aktual indikator "${ind.name}" tidak boleh negatif.`);
    }
  }

  total = round2(total);
  if (Math.abs(total - 100) > EPSILON) {
    errors.push(`Total bobot indikator divisi harus tepat 100% (saat ini ${total}%).`);
  }

  return {
    valid: errors.length === 0,
    total,
    errors,
  };
}

export function evaluateIndicator(indicator: KPIIndicator): IndicatorEvaluation {
  if (!Number.isFinite(indicator.target) || indicator.target <= 0) {
    return {
      indicatorId: indicator.id,
      divisionId: indicator.divisionId,
      name: indicator.name,
      target: indicator.target,
      actual: indicator.actual,
      unit: indicator.unit,
      weight: indicator.weight,
      allowOverachievement: indicator.allowOverachievement,
      status: 'INVALID',
      rawAchievement: null,
      score: null,
    };
  }

  // CRITICAL PRINCIPLE: Missing data is NOT ASSESSED, NEVER zero!
  if (
    indicator.actual === null ||
    indicator.actual === undefined ||
    !Number.isFinite(indicator.actual)
  ) {
    return {
      indicatorId: indicator.id,
      divisionId: indicator.divisionId,
      name: indicator.name,
      target: indicator.target,
      actual: null,
      unit: indicator.unit,
      weight: indicator.weight,
      allowOverachievement: indicator.allowOverachievement,
      status: 'NOT_ASSESSED',
      rawAchievement: null,
      score: null,
    };
  }

  const safeActual = Math.max(0, indicator.actual);
  const rawAchievement = (safeActual / indicator.target) * 100;
  const capped = indicator.allowOverachievement
    ? rawAchievement
    : Math.min(100, rawAchievement);

  return {
    indicatorId: indicator.id,
    divisionId: indicator.divisionId,
    name: indicator.name,
    target: indicator.target,
    actual: safeActual,
    unit: indicator.unit,
    weight: indicator.weight,
    allowOverachievement: indicator.allowOverachievement,
    status: 'ASSESSED',
    rawAchievement: round2(rawAchievement),
    score: round2(capped),
  };
}

export function getDivisionStatusLabel(score: number | null): string {
  if (score === null) return 'Belum Dinilai';
  if (score >= 85) return 'Sangat Baik';
  if (score >= 70) return 'Terkendali';
  if (score >= 55) return 'Perlu Fokus';
  return 'Butuh Perhatian';
}

export function getPreviousPeriod(period: string): string {
  const [yStr, mStr] = period.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  if (!Number.isFinite(y) || !Number.isFinite(m)) return period;
  if (m === 1) return `${y - 1}-12`;
  return `${y}-${String(m - 1).padStart(2, '0')}`;
}

export function evaluateOverallLifeKpi(
  divisions: LifeDivision[],
  indicators: KPIIndicator[],
  period: string,
  snapshots: MonthlySnapshot[] = []
): OverallKpiEvaluation {
  // Anti double-counting: deduplicate divisions & period-scoped indicators by ID
  const uniqueDivisions: LifeDivision[] = [];
  const divIds = new Set<string>();
  for (const d of divisions) {
    if (!divIds.has(d.id)) {
      divIds.add(d.id);
      uniqueDivisions.push(d);
    }
  }

  const uniquePeriodIndicators: KPIIndicator[] = [];
  const indIds = new Set<string>();
  for (const ind of indicators) {
    if (ind.period === period && !indIds.has(ind.id)) {
      indIds.add(ind.id);
      uniquePeriodIndicators.push(ind);
    }
  }

  const prevPeriod = getPreviousPeriod(period);
  const prevSnapshot = snapshots.find((s) => s.period === prevPeriod);

  const divisionWeightValidation = validateDivisionWeights(uniqueDivisions);
  const indicatorWeightErrors: Record<string, string[]> = {};

  let totalIndicatorsCount = 0;
  let measuredIndicatorsCount = 0;

  const divisionEvaluations: DivisionEvaluation[] = uniqueDivisions.map((div) => {
    const divIndicators = uniquePeriodIndicators.filter((i) => i.divisionId === div.id);
    const weightCheck = validateIndicatorWeights(divIndicators, div.id, period);
    if (!weightCheck.valid) {
      indicatorWeightErrors[div.id] = weightCheck.errors;
    }

    const evaluated = divIndicators.map(evaluateIndicator);
    const validMeasured = evaluated.filter((e) => e.status === 'ASSESSED' && e.score !== null);

    totalIndicatorsCount += evaluated.length;
    measuredIndicatorsCount += validMeasured.length;

    const totalIndWeight = divIndicators.reduce((acc, i) => acc + Math.max(0, i.weight), 0);
    const measuredIndWeight = validMeasured.reduce((acc, i) => acc + Math.max(0, i.weight), 0);

    let divisionScore: number | null = null;
    if (validMeasured.length > 0) {
      if (measuredIndWeight > 0) {
        const weightedSum = validMeasured.reduce(
          (acc, i) => acc + (i.score as number) * Math.max(0, i.weight),
          0
        );
        divisionScore = round2(weightedSum / measuredIndWeight);
      } else {
        const avg =
          validMeasured.reduce((acc, i) => acc + (i.score as number), 0) / validMeasured.length;
        divisionScore = round2(avg);
      }
    }

    const previousScore =
      prevSnapshot && prevSnapshot.divisionScores[div.id] !== undefined
        ? prevSnapshot.divisionScores[div.id]
        : null;

    let delta: number | null = null;
    let trend: 'up' | 'down' | 'stable' | 'untracked' = 'untracked';
    if (divisionScore !== null && previousScore !== null) {
      delta = round2(divisionScore - previousScore);
      if (delta >= 1.5) trend = 'up';
      else if (delta <= -1.5) trend = 'down';
      else trend = 'stable';
    } else if (divisionScore !== null) {
      trend = 'stable';
    }

    return {
      divisionId: div.id,
      name: div.name,
      shortName: div.shortName,
      weight: div.weight,
      status: divisionScore !== null ? 'ASSESSED' : 'NOT_ASSESSED',
      score: divisionScore,
      previousScore,
      delta,
      trend,
      measuredCount: validMeasured.length,
      totalCount: evaluated.length,
      dataCoveragePercent:
        evaluated.length > 0 ? round2((validMeasured.length / evaluated.length) * 100) : 0,
      weightCoveragePercent:
        totalIndWeight > 0 ? round2((measuredIndWeight / totalIndWeight) * 100) : 0,
      indicatorWeightValid: weightCheck.valid,
      indicatorWeightTotal: weightCheck.total,
      indicators: evaluated,
      statusLabel: getDivisionStatusLabel(divisionScore),
    };
  });

  // Normalize Overall Life KPI strictly across assessed divisions with valid data
  const assessedDivisions = divisionEvaluations.filter(
    (d) => d.status === 'ASSESSED' && d.score !== null
  );
  const assessedWeightSum = assessedDivisions.reduce((acc, d) => acc + Math.max(0, d.weight), 0);

  let overallScore: number | null = null;
  if (assessedDivisions.length > 0) {
    if (assessedWeightSum > 0) {
      const weightedSum = assessedDivisions.reduce(
        (acc, d) => acc + (d.score as number) * Math.max(0, d.weight),
        0
      );
      overallScore = round2(weightedSum / assessedWeightSum);
    } else {
      const avg =
        assessedDivisions.reduce((acc, d) => acc + (d.score as number), 0) /
        assessedDivisions.length;
      overallScore = round2(avg);
    }
  }

  const previousOverallScore = prevSnapshot ? prevSnapshot.overallKpiScore : null;
  const delta =
    overallScore !== null && previousOverallScore !== null
      ? round2(overallScore - previousOverallScore)
      : null;

  const dataCoveragePercent =
    totalIndicatorsCount > 0 ? round2((measuredIndicatorsCount / totalIndicatorsCount) * 100) : 0;

  return {
    period,
    status: overallScore !== null ? 'ASSESSED' : 'NOT_ASSESSED',
    overallScore,
    previousOverallScore,
    delta,
    dataCoveragePercent,
    measuredIndicatorsCount,
    totalIndicatorsCount,
    assessedDivisionsCount: assessedDivisions.length,
    totalDivisionsCount: uniqueDivisions.length,
    divisionWeightValidation,
    indicatorWeightErrors,
    divisions: divisionEvaluations,
  };
}
