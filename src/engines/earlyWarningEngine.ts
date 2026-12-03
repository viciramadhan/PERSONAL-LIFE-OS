import type { LifeAlert, LifeOSState } from '../types/lifeos';
import { evaluateOverallLifeKpi } from './kpiEngine';
import { analyzeLifeBalance } from './lifeBalanceEngine';
import { computeFinancialSummary, formatIDR } from './financialEngine';

export function detectEarlyWarnings(state: LifeOSState): LifeAlert[] {
  const alerts: LifeAlert[] = [];
  const now = new Date().toISOString();
  const userId = state.profile.userId;
  const kpiEval = evaluateOverallLifeKpi(
    state.divisions,
    state.kpis,
    state.activePeriod,
    state.snapshots
  );
  const balance = analyzeLifeBalance(state.divisions, state.balanceAssessments, state.activePeriod);
  const finance = computeFinancialSummary(
    state.transactions,
    state.financeState,
    state.activePeriod,
    'monthly'
  );

  const sortedSnapshots = [...state.snapshots].sort((a, b) => a.period.localeCompare(b.period));
  const recentSnapshots = sortedSnapshots.slice(-2);

  const pushAlert = (
    ruleCode: string,
    payload: Omit<LifeAlert, 'id' | 'userId' | 'ruleCode' | 'status' | 'createdAt' | 'updatedAt'>
  ) => {
    const id = `alert-${ruleCode.toLowerCase()}-${state.activePeriod}`;
    const override = state.alertOverrides[id];
    alerts.push({
      id,
      userId,
      ruleCode,
      status: override ?? 'active',
      createdAt: now,
      updatedAt: now,
      ...payload,
    });
  };

  // 1. Health declining across consecutive months
  const currentHealth = kpiEval.divisions.find((d) => d.divisionId === 'health')?.score ?? null;
  if (recentSnapshots.length >= 2 && currentHealth !== null) {
    const h1 = recentSnapshots[0].divisionScores.health;
    const h2 = recentSnapshots[1].divisionScores.health;
    if (h1 !== null && h2 !== null && h2 < h1 && currentHealth < h2) {
      pushAlert('HEALTH_DECLINE', {
        divisionId: 'health',
        severity: 'high',
        condition: 'Indikator Kesehatan & Kebugaran menurun selama 3 periode berturut-turut',
        supportingData: `${recentSnapshots[0].period}: ${h1}% → ${recentSnapshots[1].period}: ${h2}% → ${state.activePeriod}: ${currentHealth}%`,
        possibleExplanations:
          'Pola ini berkorelasi dengan berkurangnya aktivitas fisik, jam tidur yang terpotong, atau beban kerja yang meningkat (bukan diagnosis medis).',
        suggestedReview: 'Tinjau catatan tidur, jadwal olahraga mingguan, dan kepadatan agenda kerja bulan ini.',
        recommendedNextAction: 'Tetapkan minimal 3 blok waktu istirahat atau olahraga ringan di Action Planner minggu depan.',
      });
    }
  }

  // 2. Family satisfaction declining or low
  const familyBal = balance.items.find((i) => i.divisionId === 'family');
  if (familyBal && (familyBal.satisfaction <= 2 || familyBal.priorityGap >= 16)) {
    pushAlert('FAMILY_SATISFACTION_LOW', {
      divisionId: 'family',
      severity: familyBal.priorityGap >= 16 ? 'high' : 'medium',
      condition: 'Kepuasan Keluarga & Relasi berada di zona prioritas perhatian',
      supportingData: `Kepentingan ${familyBal.importance}/5, Kepuasan ${familyBal.satisfaction}/5 (Priority Gap: ${familyBal.priorityGap}), alokasi ${familyBal.hoursPerWeek} jam/minggu.`,
      possibleExplanations:
        'Terdapat selisih antara nilai tinggi yang Anda berikan pada keluarga dengan waktu berkualitas yang terealisasi akhir-akhir ini.',
      suggestedReview: 'Evaluasi hambatan jadwal yang paling sering menggeser waktu bersama keluarga.',
      recommendedNextAction: 'Jadwalkan 1 sesi waktu berkualitas bebas gawai bersama keluarga minggu ini.',
    });
  }

  // 3. Expenses exceeding monthly budget
  if (
    state.profile.monthlyExpenseBudget > 0 &&
    finance.totalExpenses > state.profile.monthlyExpenseBudget
  ) {
    const excess = finance.totalExpenses - state.profile.monthlyExpenseBudget;
    pushAlert('EXPENSE_OVER_BUDGET', {
      divisionId: 'financial',
      severity: excess / state.profile.monthlyExpenseBudget > 0.15 ? 'high' : 'medium',
      condition: 'Pengeluaran bulan ini melampaui anggaran yang Anda tetapkan',
      supportingData: `Pengeluaran aktual ${formatIDR(finance.totalExpenses)} dibanding anggaran ${formatIDR(state.profile.monthlyExpenseBudget)} (+${formatIDR(excess)}).`,
      possibleExplanations:
        'Bisa dipengaruhi pengeluaran insidental, lonjakan kategori gaya hidup, atau anggaran dasar yang perlu disesuaikan.',
      suggestedReview: 'Periksa 3 kategori pengeluaran terbesar di Financial Center.',
      recommendedNextAction: 'Tunda pengeluaran non-esensial selama sisa bulan ini dan evaluasi pos kategori teratas.',
    });
  }

  // 4. Income rising while savings ratio remains stagnant or declines
  const prevSnap = recentSnapshots[recentSnapshots.length - 1];
  if (
    prevSnap &&
    prevSnap.totalIncome > 0 &&
    finance.totalIncome > prevSnap.totalIncome * 1.05 &&
    finance.savingsRatio !== null &&
    prevSnap.savingsRatio !== null &&
    finance.savingsRatio <= prevSnap.savingsRatio
  ) {
    pushAlert('LIFESTYLE_CREEP', {
      divisionId: 'financial',
      severity: 'medium',
      condition: 'Pemasukan meningkat tetapi rasio tabungan stagnan atau menurun',
      supportingData: `Pemasukan naik dari ${formatIDR(prevSnap.totalIncome)} menjadi ${formatIDR(finance.totalIncome)}, namun rasio tabungan berubah dari ${prevSnap.savingsRatio}% menjadi ${finance.savingsRatio}%.`,
      possibleExplanations:
        'Kenaikan pendapatan sering diikuti peningkatan biaya hidup otomatis (lifestyle inflation) atau kewajiban baru.',
      suggestedReview: 'Bandingkan pos pengeluaran tetap dan variabel antara bulan lalu dan bulan ini.',
      recommendedNextAction: 'Otomatiskan pemisahan tabungan di awal bulan segera setelah pemasukan diterima.',
    });
  }

  // 5. Career improving while Happiness declines
  const careerEval = kpiEval.divisions.find((d) => d.divisionId === 'career');
  const happinessEval = kpiEval.divisions.find((d) => d.divisionId === 'happiness');
  if (
    careerEval?.delta !== null &&
    careerEval?.delta !== undefined &&
    careerEval.delta >= 4 &&
    happinessEval?.delta !== null &&
    happinessEval?.delta !== undefined &&
    happinessEval.delta <= -4
  ) {
    pushAlert('CAREER_HAPPINESS_DIVERGENCE', {
      divisionId: 'happiness',
      severity: 'medium',
      condition: 'Skor Karier meningkat bersamaan dengan penurunan skor Kebahagiaan & Makna',
      supportingData: `Karier ${careerEval.delta > 0 ? '+' : ''}${careerEval.delta} poin, sementara Kebahagiaan ${happinessEval.delta} poin dibanding periode sebelumnya.`,
      possibleExplanations:
        'Peningkatan capaian kerja terkadang berkorelasi dengan berkurangnya ruang rekreasi, pemulihan energi, atau aktivitas bermakna (bukan kesimpulan sebab-akibat mutlak).',
      suggestedReview: 'Tinjau catatan refleksi harian dan kepuasan aktivitas di luar pekerjaan.',
      recommendedNextAction: 'Tambahkan satu aktivitas yang memberi energi positif di jadwal akhir pekan Anda.',
    });
  }

  // 6. Important goals repeatedly postponed
  const postponedHighGoals = state.goals.filter(
    (g) => g.priority === 'high' && (g.status === 'postponed' || g.postponedCount >= 2)
  );
  if (postponedHighGoals.length > 0) {
    pushAlert('POSTPONED_KEY_GOALS', {
      divisionId: postponedHighGoals[0].divisionId,
      severity: postponedHighGoals.some((g) => g.postponedCount >= 2) ? 'high' : 'medium',
      condition: `${postponedHighGoals.length} tujuan prioritas tinggi berulang kali tertunda`,
      supportingData: postponedHighGoals
        .slice(0, 2)
        .map((g) => `"${g.title}" (ditunda ${g.postponedCount}x)`)
        .join('; '),
      possibleExplanations:
        'Target mungkin terlalu besar tanpa langkah mingguan kecil, bertabrakan dengan komitmen lain, atau tidak lagi selaras dengan prioritas aktual.',
      suggestedReview: 'Evaluasi apakah tujuan ini perlu dipecah menjadi milestone lebih kecil atau dijadwal ulang secara sadar.',
      recommendedNextAction: 'Pecah satu tujuan yang tertunda menjadi 1 aksi mingguan berdurasi di bawah 60 menit.',
    });
  }

  // 7. Excessive time concentration in one division
  const highConcentration = balance.items.find((i) => i.timeSharePercent >= 55);
  if (highConcentration && balance.highPriorityAreas.length > 0) {
    pushAlert('TIME_CONCENTRATION', {
      divisionId: highConcentration.divisionId,
      severity: 'medium',
      condition: `Konsentrasi waktu tinggi di divisi ${highConcentration.divisionName}`,
      supportingData: `${highConcentration.hoursPerWeek} jam/minggu (${highConcentration.timeSharePercent}% dari total ${balance.totalTrackedHours} jam tercatat), sementara ${balance.highPriorityAreas.map((a) => a.shortName).join(', ')} berada di Prioritas Tinggi.`,
      possibleExplanations:
        'Alokasi waktu yang tidak seimbang belum tentu salah dalam fase tertentu, namun patut ditinjau jika area penting lain mengalami kesenjangan tinggi.',
      suggestedReview: 'Tinjau Life Balance Matrix untuk memastikan distribusi waktu ini adalah pilihan strategis yang disadari.',
      recommendedNextAction: 'Pertimbangkan merelokasi 2–4 jam/minggu ke divisi dengan Priority Gap tertinggi.',
    });
  }

  return alerts;
}
