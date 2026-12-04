import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Circle,
  Heart,
  Plus,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useLifeOS } from '../context/LifeOSContext';
import { formatIDR } from '../engines/financialEngine';
import {
  EmptyStateCard,
  InfoTooltip,
  InlineOnboardingBanner,
  formatPeriodLabel,
} from '../components/UXHelpers';
import type { AppTab, QuickInputMode } from '../types/navigation';

interface HomeViewProps {
  showOnboarding: boolean;
  onDismissOnboarding: () => void;
  onNavigate: (tab: AppTab, subTab?: string) => void;
  onOpenQuickInput: (mode?: QuickInputMode) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  showOnboarding,
  onDismissOnboarding,
  onNavigate,
  onOpenQuickInput,
}) => {
  const {
    state,
    kpiEvaluation,
    lifeBalance,
    monthlyFinance,
    alerts,
    upsertAction,
    showToast,
  } = useLifeOS();

  const activeAlerts = useMemo(
    () => alerts.filter((a) => a.status === 'active'),
    [alerts]
  );

  // Pillar summaries: Keuangan, Kesehatan, Keluarga, Target Utama
  const healthDiv = useMemo(
    () => kpiEvaluation.divisions.find((d) => d.divisionId === 'health'),
    [kpiEvaluation.divisions]
  );
  const familyDiv = useMemo(
    () => kpiEvaluation.divisions.find((d) => d.divisionId === 'family'),
    [kpiEvaluation.divisions]
  );
  const familyBalance = useMemo(
    () => lifeBalance.items.find((b) => b.divisionId === 'family'),
    [lifeBalance.items]
  );
  const healthBalance = useMemo(
    () => lifeBalance.items.find((b) => b.divisionId === 'health'),
    [lifeBalance.items]
  );

  const activeGoals = useMemo(
    () => state.goals.filter((g) => g.status === 'active' || g.status === 'postponed'),
    [state.goals]
  );

  const avgGoalProgress = useMemo(() => {
    if (activeGoals.length === 0) return null;
    const total = activeGoals.reduce((acc, g) => {
      const denom = g.targetValue - g.baseline;
      if (denom <= 0) return acc;
      const pct = Math.min(100, Math.max(0, ((g.actualValue - g.baseline) / denom) * 100));
      return acc + pct;
    }, 0);
    return Math.round(total / activeGoals.length);
  }, [activeGoals]);

  const primaryGoal = useMemo(
    () => activeGoals.find((g) => g.priority === 'high') || activeGoals[0] || null,
    [activeGoals]
  );

  // Q1: Plain-language verdict for "Bagaimana kondisi hidup saya saat ini?"
  const overallStatusSummary = useMemo(() => {
    const score = kpiEvaluation.overallScore;
    const bal = lifeBalance.lifeBalanceScore;
    if (score === null && bal === null) {
      return 'Data bulan ini masih kosong. Mulai dengan mencatat 1 aktivitas hari ini — data kosong tidak pernah dihitung sebagai nilai nol.';
    }
    if (score !== null && score >= 80 && (bal === null || bal >= 75)) {
      return 'Kondisi hidup Anda bulan ini berada di jalur yang sehat dan cukup seimbang.';
    }
    if (score !== null && score >= 65) {
      return activeAlerts.length > 0
        ? 'Secara umum cukup stabil, namun ada beberapa hal penting yang sebaiknya mulai diperhatikan.'
        : 'Perkembangan berjalan cukup baik. Fokus pada menjaga ritme yang berkelanjutan.';
    }
    return 'Beberapa aspek hidup sedang membutuhkan perhatian dan jeda penyesuaian agar kembali seimbang.';
  }, [activeAlerts.length, kpiEvaluation.overallScore, lifeBalance.lifeBalanceScore]);

  // Q2: What is going well? (Top 2 assessed divisions or positive financial indicator)
  const goingWellItems = useMemo(() => {
    const items: Array<{ title: string; detail: string; tab: AppTab; subTab?: string }> = [];
    const assessed = [...kpiEvaluation.divisions]
      .filter((d) => d.score !== null && d.score >= 70)
      .sort((a, b) => (b.score ?? 0) - (a.score ?? 0));

    assessed.slice(0, 2).forEach((d) => {
      items.push({
        title: `${d.name} (${d.score}%)`,
        detail:
          d.delta !== null && d.delta > 0
            ? `Naik +${d.delta} poin dibanding bulan sebelumnya.`
            : 'Berjalan konsisten sesuai target bulan ini.',
        tab: 'perkembangan',
        subTab: 'indikator',
      });
    });

    if (items.length < 2 && monthlyFinance.netCashFlow > 0) {
      items.push({
        title: 'Arus kas bulan ini positif',
        detail: `Sisa kas +${formatIDR(monthlyFinance.netCashFlow, true)}${
          monthlyFinance.savingsRatio !== null
            ? ` dengan rasio tabungan ${monthlyFinance.savingsRatio}%`
            : ''
        }.`,
        tab: 'keuangan',
      });
    }

    return items;
  }, [kpiEvaluation.divisions, monthlyFinance.netCashFlow, monthlyFinance.savingsRatio]);

  // Q3 & Q4: What needs attention right now? (Top balance gap + active warning)
  const attentionItems = useMemo(() => {
    const items: Array<{
      title: string;
      detail: string;
      severity: 'high' | 'medium';
      actionLabel: string;
      tab: AppTab;
      subTab?: string;
    }> = [];

    if (lifeBalance.highPriorityAreas.length > 0) {
      const topGap = lifeBalance.highPriorityAreas[0];
      items.push({
        title: `${topGap.divisionName} butuh perhatian lebih`,
        detail: `Tingkat kepentingan ${topGap.importance}/5, tetapi kepuasan baru ${topGap.satisfaction}/5 (${topGap.hoursPerWeek} jam/minggu).`,
        severity: 'high',
        actionLabel: 'Atur Keseimbangan',
        tab: 'perkembangan',
        subTab: 'keseimbangan',
      });
    }

    if (activeAlerts.length > 0) {
      const firstAlert = activeAlerts[0];
      items.push({
        title: firstAlert.condition,
        detail: firstAlert.supportingData,
        severity: firstAlert.severity === 'high' ? 'high' : 'medium',
        actionLabel: 'Lihat Peringatan',
        tab: 'perkembangan',
        subTab: 'rekap',
      });
    }

    if (items.length < 2 && kpiEvaluation.dataCoveragePercent < 70) {
      items.push({
        title: `Kelengkapan data bulan ini ${kpiEvaluation.dataCoveragePercent}%`,
        detail: `Baru ${kpiEvaluation.measuredIndicatorsCount} dari ${kpiEvaluation.totalIndicatorsCount} indikator yang terisi. Lengkapi pelan-pelan agar gambaran makin akurat.`,
        severity: 'medium',
        actionLabel: 'Isi Indikator',
        tab: 'perkembangan',
        subTab: 'indikator',
      });
    }

    return items.slice(0, 2);
  }, [
    activeAlerts,
    kpiEvaluation.dataCoveragePercent,
    kpiEvaluation.measuredIndicatorsCount,
    kpiEvaluation.totalIndicatorsCount,
    lifeBalance.highPriorityAreas,
  ]);

  // Q5: Today's priorities (max 3 active) & single best action today
  const todayPriorities = useMemo(() => {
    const tops = state.actions.filter((a) => a.isTopPriority && a.status !== 'done');
    if (tops.length > 0) return tops.slice(0, 3);
    return state.actions.filter((a) => a.status !== 'done').slice(0, 3);
  }, [state.actions]);

  const bestSingleAction = useMemo(() => {
    if (todayPriorities.length > 0) {
      return {
        title: todayPriorities[0].title,
        reason: `Prioritas utama dengan tenggat ${todayPriorities[0].deadline}. Selesaikan satu langkah kecil hari ini.`,
        actionId: todayPriorities[0].id,
      };
    }
    if (lifeBalance.highPriorityAreas.length > 0) {
      const gap = lifeBalance.highPriorityAreas[0];
      return {
        title: `Luangkan 30 menit khusus untuk ${gap.divisionName}`,
        reason: `Aspek ini sangat penting bagi Anda (${gap.importance}/5), namun kepuasannya masih rendah (${gap.satisfaction}/5).`,
        actionId: null,
      };
    }
    return {
      title: 'Catat 1 aktivitas bermakna hari ini',
      reason: 'Pencatatan singkat di bawah 30 detik membantu menjaga kesadaran arah hidup Anda.',
      actionId: null,
    };
  }, [lifeBalance.highPriorityAreas, todayPriorities]);

  // Simple 1-chart trend with clear explanation
  const trendData = useMemo(() => {
    const hist = [...state.snapshots]
      .sort((a, b) => a.period.localeCompare(b.period))
      .slice(-6)
      .map((s) => ({
        bulan: s.period.slice(5) + '/' + s.period.slice(2, 4),
        kondisi: s.overallKpiScore,
        keseimbangan: s.lifeBalanceScore,
      }));
    const hasCurrent = state.snapshots.some((s) => s.period === state.activePeriod);
    if (!hasCurrent) {
      hist.push({
        bulan: state.activePeriod.slice(5) + '/' + state.activePeriod.slice(2, 4) + ' (Kini)',
        kondisi: kpiEvaluation.overallScore,
        keseimbangan: lifeBalance.lifeBalanceScore,
      });
    }
    return hist;
  }, [kpiEvaluation.overallScore, lifeBalance.lifeBalanceScore, state.activePeriod, state.snapshots]);

  const handleTogglePriorityDone = (actionId: string) => {
    const act = state.actions.find((a) => a.id === actionId);
    if (!act) return;
    const nextStatus = act.status === 'done' ? 'todo' : 'done';
    const res = upsertAction({ ...act, status: nextStatus });
    if (!res.ok) {
      showToast('error', res.error || 'Gagal memperbarui status tindakan.');
      return;
    }
    showToast(
      'success',
      nextStatus === 'done'
        ? `Bagus! "${act.title}" ditandai selesai.`
        : `"${act.title}" dibuka kembali.`
    );
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Inline Onboarding Guide for new users */}
      {showOnboarding && (
        <InlineOnboardingBanner
          onQuickLog={() => onOpenQuickInput('activity')}
          onOpenAdvisor={() => onNavigate('advisor')}
          onDismiss={onDismissOnboarding}
        />
      )}

      {/* Greeting & Main Quick Action */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-teal-600 dark:text-teal-400">
            Ringkasan {formatPeriodLabel(state.activePeriod)}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Halo, {state.profile.displayName}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
            {overallStatusSummary}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onOpenQuickInput('activity')}
            className="min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Catat Aktivitas
          </button>
          <button
            type="button"
            onClick={() => onNavigate('advisor')}
            className="min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            Tanya AI Advisor
          </button>
        </div>
      </section>

      {/* FOCAL ANCHOR: Answers Q1 (Kondisi Saat Ini) + Q5 (Satu Tindakan Terbaik Hari Ini) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Skor Kondisi Kehidupan & Keseimbangan Hidup */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 sm:p-6 flex flex-col justify-between gap-5">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Bagaimana kondisi hidup saya saat ini?
            </p>
            <div className="mt-4 grid grid-cols-2 gap-4 sm:gap-6">
              <div>
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <span>Skor Kondisi Kehidupan</span>
                  <InfoTooltip
                    label="Skor Kondisi Kehidupan"
                    explanation="Rata-rata tertimbang dari 7 aspek kehidupan Anda bulan ini. Indikator yang belum diisi tidak dihitung sebagai nol agar penilaian tetap adil."
                  />
                </div>
                <div className="mt-1.5 flex items-baseline gap-2">
                  <span className="text-3xl sm:text-4xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                    {kpiEvaluation.overallScore !== null ? `${kpiEvaluation.overallScore}%` : '—'}
                  </span>
                  {kpiEvaluation.delta !== null && (
                    <span
                      className={`text-xs font-mono font-semibold tabular-nums ${
                        kpiEvaluation.delta >= 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {kpiEvaluation.delta >= 0 ? '+' : ''}
                      {kpiEvaluation.delta} vs bln lalu
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {kpiEvaluation.overallScore !== null
                    ? kpiEvaluation.overallScore >= 80
                      ? 'Sangat terjaga'
                      : kpiEvaluation.overallScore >= 65
                        ? 'Cukup stabil'
                        : 'Perlu penyesuaian'
                    : 'Belum ada indikator terisi'}
                </p>
              </div>

              <div>
                <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <span>Keseimbangan Hidup</span>
                  <InfoTooltip
                    label="Keseimbangan Hidup"
                    explanation="Mengukur seberapa selaras kepuasan Anda dengan hal-hal yang paling penting bagi Anda — bukan memaksa semua aspek mendapat waktu yang sama."
                  />
                </div>
                <div className="mt-1.5 flex items-baseline gap-2">
                  <span className="text-3xl sm:text-4xl font-bold font-mono tabular-nums text-teal-600 dark:text-teal-400">
                    {lifeBalance.lifeBalanceScore !== null ? `${lifeBalance.lifeBalanceScore}%` : '—'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {lifeBalance.highPriorityAreas.length > 0
                    ? `${lifeBalance.highPriorityAreas.length} aspek perlu perhatian khusus`
                    : 'Selaras dengan prioritas Anda'}
                </p>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
              <span>
                Kelengkapan data:{' '}
                <strong className="font-mono text-slate-900 dark:text-white">
                  {kpiEvaluation.dataCoveragePercent}%
                </strong>{' '}
                ({kpiEvaluation.measuredIndicatorsCount}/{kpiEvaluation.totalIndicatorsCount} indikator)
              </span>
              <InfoTooltip
                label="Kelengkapan Data"
                explanation="Menunjukkan berapa banyak indikator bulan ini yang sudah Anda isi. Data yang masih kosong tidak pernah dianggap kegagalan."
              />
            </div>
            <button
              type="button"
              onClick={() => onNavigate('perkembangan', 'indikator')}
              className="inline-flex items-center gap-1 font-medium text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
            >
              Lihat 7 Aspek Hidup
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Right: Satu Tindakan Terbaik Hari Ini */}
        <div className="lg:col-span-5 rounded-2xl border border-teal-500/30 bg-teal-50/50 dark:bg-teal-950/25 p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-teal-700 dark:text-teal-300">
              Satu tindakan terbaik untuk hari ini
            </p>
            <h2 className="mt-2 text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-snug">
              {bestSingleAction.title}
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {bestSingleAction.reason}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            {bestSingleAction.actionId ? (
              <button
                type="button"
                onClick={() => handleTogglePriorityDone(bestSingleAction.actionId!)}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                Tandai Selesai
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onOpenQuickInput('activity')}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Catat Sekarang
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('aktivitas', 'tindakan')}
              className="min-h-[44px] inline-flex items-center gap-1 px-3 py-2 text-sm font-medium text-teal-700 dark:text-teal-300 hover:underline cursor-pointer"
            >
              Semua Prioritas
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 4 CORE LIFE PILLAR CARDS: Keuangan, Kesehatan, Keluarga, Target Utama */}
      <section aria-label="Ringkasan Pilar Utama">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Keuangan */}
          <button
            type="button"
            onClick={() => onNavigate('keuangan')}
            className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 hover:border-teal-500/60 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Kondisi Keuangan
              </span>
              <Wallet className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            </div>
            <p
              className={`mt-2.5 text-xl font-bold font-mono tabular-nums ${
                monthlyFinance.netCashFlow >= 0
                  ? 'text-slate-900 dark:text-white'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {monthlyFinance.netCashFlow >= 0 ? '+' : ''}
              {formatIDR(monthlyFinance.netCashFlow, true)}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Sisa kas bulan ini · Aset bersih {formatIDR(monthlyFinance.netWorth, true)}
            </p>
          </button>

          {/* Kesehatan */}
          <button
            type="button"
            onClick={() => onNavigate('perkembangan', 'indikator')}
            className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 hover:border-teal-500/60 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Kondisi Kesehatan
              </span>
              <Heart className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            </div>
            <p className="mt-2.5 text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {healthDiv?.score !== null && healthDiv?.score !== undefined
                ? `${healthDiv.score}%`
                : 'Belum diisi'}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {healthDiv?.statusLabel || 'Belum dinilai'}
              {healthBalance ? ` · Kepuasan ${healthBalance.satisfaction}/5` : ''}
            </p>
          </button>

          {/* Keluarga */}
          <button
            type="button"
            onClick={() => onNavigate('perkembangan', 'keseimbangan')}
            className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 hover:border-teal-500/60 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Kondisi Keluarga
              </span>
              <Users className="w-4 h-4 text-sky-600 dark:text-sky-400" />
            </div>
            <p className="mt-2.5 text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {familyDiv?.score !== null && familyDiv?.score !== undefined
                ? `${familyDiv.score}%`
                : 'Belum diisi'}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {familyBalance
                ? `Kepuasan ${familyBalance.satisfaction}/5 · ${familyBalance.hoursPerWeek} jam/mgg`
                : 'Ketuk untuk menilai waktu keluarga'}
            </p>
          </button>

          {/* Target Utama */}
          <button
            type="button"
            onClick={() => onNavigate('perkembangan', 'target')}
            className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 hover:border-teal-500/60 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Target Utama
              </span>
              <Target className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            </div>
            <p className="mt-2.5 text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {avgGoalProgress !== null ? `${avgGoalProgress}%` : `${activeGoals.length} target`}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">
              {primaryGoal ? primaryGoal.title : 'Belum ada target utama aktif'}
            </p>
          </button>
        </div>
      </section>

      {/* ANSWERS Q2 (Sudah Berjalan Baik) & Q3/Q4 (Sedang Bermasalah / Perlu Perhatian) */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Berjalan Baik */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Yang sudah berjalan baik
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Hal-hal positif yang layak Anda pertahankan bulan ini.
              </p>
            </div>
            <ShieldCheck className="w-5 h-5 text-emerald-500 shrink-0" />
          </div>

          {goingWellItems.length === 0 ? (
            <EmptyStateCard
              title="Belum ada sorotan positif bulan ini"
              description="Catat aktivitas harian atau perbarui target bulanan agar sistem dapat menyoroti kemajuan Anda."
              actionLabel="Catat Aktivitas"
              onAction={() => onOpenQuickInput('activity')}
            />
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {goingWellItems.map((item, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => onNavigate(item.tab, item.subTab)}
                  className="w-full py-3.5 first:pt-1 last:pb-0 text-left flex items-center justify-between gap-3 hover:opacity-80 transition-opacity cursor-pointer"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {item.title}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                      {item.detail}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Perlu Perhatian & Peringatan Penting */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Perlu perhatian & peringatan penting
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {activeAlerts.length > 0
                  ? `${activeAlerts.length} peringatan dini aktif berdasarkan pola data Anda.`
                  : 'Tidak ada peringatan serius yang terdeteksi saat ini.'}
              </p>
            </div>
            <AlertTriangle
              className={`w-5 h-5 shrink-0 ${
                attentionItems.length > 0 ? 'text-amber-500' : 'text-emerald-500'
              }`}
            />
          </div>

          {attentionItems.length === 0 ? (
            <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-900/40 p-4 text-sm text-emerald-800 dark:text-emerald-300">
              Semua aspek yang tercatat berada dalam kondisi wajar. Tetap jaga waktu istirahat dan keseimbangan Anda.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {attentionItems.map((item, i) => (
                <div key={i} className="py-3.5 first:pt-1 last:pb-0 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        <span
                          className={`mr-1.5 text-xs font-semibold ${
                            item.severity === 'high'
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          [{item.severity === 'high' ? 'Penting' : 'Perhatian'}]
                        </span>
                        {item.title}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(item.tab, item.subTab)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
                  >
                    {item.actionLabel}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* BOTTOM SPLIT: Prioritas Hari Ini (Interactive Checklist) + 1 Simple Explained Trend Chart */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Prioritas Hari Ini */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Prioritas hari ini
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Maksimal 3 fokus utama agar pikiran tetap tenang.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('aktivitas', 'tindakan')}
              className="text-xs font-medium text-teal-600 dark:text-teal-400 hover:underline whitespace-nowrap cursor-pointer"
            >
              Kelola
            </button>
          </div>

          {todayPriorities.length === 0 ? (
            <EmptyStateCard
              title="Belum ada prioritas aktif"
              description="Tambahkan 1–3 tindakan terpenting minggu ini agar hari Anda lebih terarah."
              actionLabel="Buat Prioritas"
              onAction={() => onNavigate('aktivitas', 'tindakan')}
            />
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {todayPriorities.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => handleTogglePriorityDone(act.id)}
                  className="w-full min-h-[56px] py-3 flex items-start gap-3 text-left hover:bg-slate-50/70 dark:hover:bg-slate-800/30 rounded-lg px-1 -mx-1 transition-colors cursor-pointer"
                >
                  {act.status === 'done' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 mt-0.5 shrink-0" />
                  ) : (
                    <Circle className="w-5 h-5 text-slate-400 mt-0.5 shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-slate-900 dark:text-white leading-snug">
                      {act.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Tenggat {act.deadline} ·{' '}
                      {act.horizon === 'daily'
                        ? 'Harian'
                        : act.horizon === 'weekly'
                          ? 'Mingguan'
                          : 'Bulanan'}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Simple Trend Chart with Clear Explanation */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Perkembangan dari bulan ke bulan
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Garis hijau menunjukkan Skor Kondisi Kehidupan, garis biru menunjukkan Keseimbangan Hidup.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('perkembangan', 'rekap')}
              className="text-xs font-medium text-teal-600 dark:text-teal-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Lihat Rekap
            </button>
          </div>

          {trendData.length === 0 ? (
            <EmptyStateCard
              title="Grafik akan muncul setelah ada data bulanan"
              description="Simpan rekap bulanan secara berkala agar Anda dapat melihat arah kemajuan hidup dari waktu ke waktu."
            />
          ) : (
            <>
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.2} />
                    <XAxis dataKey="bulan" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fill: '#94A3B8', fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        borderColor: '#1E293B',
                        borderRadius: '0.75rem',
                        fontSize: '12px',
                        color: '#F8FAFC',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="kondisi"
                      name="Kondisi Hidup (%)"
                      stroke="#0D9488"
                      fill="#0D9488"
                      fillOpacity={0.16}
                      strokeWidth={2.5}
                      connectNulls
                    />
                    <Area
                      type="monotone"
                      dataKey="keseimbangan"
                      name="Keseimbangan (%)"
                      stroke="#0284C7"
                      fill="#0284C7"
                      fillOpacity={0.1}
                      strokeWidth={2}
                      connectNulls
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                <div className="flex items-center gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-xs bg-teal-600" />
                    Skor Kondisi Kehidupan
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-xs bg-sky-600" />
                    Keseimbangan Hidup
                  </span>
                </div>
                <span>Skala 0–100%</span>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
};
