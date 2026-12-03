import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Compass,
  Minus,
  ShieldAlert,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useLifeOS } from '../context/LifeOSContext';
import { formatIDR } from '../engines/financialEngine';

interface HomeViewProps {
  onNavigate: (tab: 'home' | 'goals' | 'daily' | 'analytics' | 'advisor' | 'settings', subTab?: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({ onNavigate }) => {
  const {
    state,
    kpiEvaluation,
    lifeBalance,
    monthlyFinance,
    alerts,
    activeAlertsCount,
  } = useLifeOS();

  const activeGoals = useMemo(
    () => state.goals.filter((g) => g.status === 'active' || g.status === 'postponed'),
    [state.goals]
  );

  const annualGoals = useMemo(
    () => state.goals.filter((g) => g.level === 'annual' && g.status !== 'cancelled'),
    [state.goals]
  );

  const annualGoalProgress = useMemo(() => {
    if (annualGoals.length === 0) return null;
    const sum = annualGoals.reduce((acc, g) => {
      if (g.status === 'completed') return acc + 100;
      const denom = g.targetValue - g.baseline;
      if (denom <= 0) return acc;
      const pct = Math.min(100, Math.max(0, ((g.actualValue - g.baseline) / denom) * 100));
      return acc + pct;
    }, 0);
    return Math.round(sum / annualGoals.length);
  }, [annualGoals]);

  const monthlyActionProgress = useMemo(() => {
    if (state.actions.length === 0) return null;
    const done = state.actions.filter((a) => a.status === 'done').length;
    return Math.round((done / state.actions.length) * 100);
  }, [state.actions]);

  const radarData = useMemo(() => {
    return kpiEvaluation.divisions.map((div) => {
      const bal = lifeBalance.items.find((b) => b.divisionId === div.divisionId);
      return {
        division: div.shortName,
        kpi: div.score ?? 0,
        kepuasan: bal ? bal.satisfaction * 20 : 0,
        kepentingan: bal ? bal.importance * 20 : 0,
      };
    });
  }, [kpiEvaluation.divisions, lifeBalance.items]);

  const trendData = useMemo(() => {
    const historical = [...state.snapshots]
      .sort((a, b) => a.period.localeCompare(b.period))
      .map((s) => ({
        period: s.period.slice(5) + '/' + s.period.slice(2, 4),
        kpi: s.overallKpiScore,
        balance: s.lifeBalanceScore,
      }));

    const hasCurrent = state.snapshots.some((s) => s.period === state.activePeriod);
    if (!hasCurrent) {
      historical.push({
        period: state.activePeriod.slice(5) + '/' + state.activePeriod.slice(2, 4) + '*',
        kpi: kpiEvaluation.overallScore,
        balance: lifeBalance.lifeBalanceScore,
      });
    }
    return historical;
  }, [state.snapshots, state.activePeriod, kpiEvaluation.overallScore, lifeBalance.lifeBalanceScore]);

  // Three most important strategic insights based on actual recorded data
  const topThreeInsights = useMemo(() => {
    const list: Array<{
      title: string;
      evidence: string;
      actionLabel: string;
      targetTab: 'goals' | 'daily' | 'analytics' | 'advisor';
      subTab?: string;
      tone: 'high' | 'attention' | 'positive';
    }> = [];

    // 1. Highest priority gap in Life Balance
    if (lifeBalance.highPriorityAreas.length > 0) {
      const topGap = lifeBalance.highPriorityAreas[0];
      list.push({
        title: `Perkuat ${topGap.divisionName} (Priority Gap ${topGap.priorityGap})`,
        evidence: `Kepentingan ${topGap.importance}/5, kepuasan ${topGap.satisfaction}/5, alokasi ${topGap.hoursPerWeek} jam/minggu.`,
        actionLabel: 'Buka Life Balance',
        targetTab: 'analytics',
        subTab: 'balance',
        tone: 'high',
      });
    }

    // 2. Highest severity active Early Warning
    const activeWarnings = alerts.filter((a) => a.status === 'active');
    if (activeWarnings.length > 0) {
      const topAlert = activeWarnings[0];
      list.push({
        title: topAlert.condition,
        evidence: topAlert.supportingData,
        actionLabel: 'Tinjau Peringatan',
        targetTab: 'analytics',
        subTab: 'warnings',
        tone: topAlert.severity === 'high' ? 'high' : 'attention',
      });
    }

    // 3. Unassessed KPI coverage or lowest assessed division
    const unassessedDivs = kpiEvaluation.divisions.filter((d) => d.status === 'NOT_ASSESSED');
    const lowestDiv = [...kpiEvaluation.divisions]
      .filter((d) => d.score !== null)
      .sort((a, b) => (a.score ?? 100) - (b.score ?? 100))[0];

    if (kpiEvaluation.dataCoveragePercent < 80) {
      list.push({
        title: `Lengkapi Cakupan Data KPI (${kpiEvaluation.dataCoveragePercent}%)`,
        evidence: `${kpiEvaluation.measuredIndicatorsCount} dari ${kpiEvaluation.totalIndicatorsCount} indikator terukur. Data kosong tidak dinilai nol agar evaluasi tetap adil.`,
        actionLabel: 'Isi KPI Bulan Ini',
        targetTab: 'goals',
        subTab: 'kpi',
        tone: 'attention',
      });
    } else if (lowestDiv) {
      list.push({
        title: `Jaga Stabilitas ${lowestDiv.name} (${lowestDiv.score}%)`,
        evidence: `Merupakan skor divisi terendah bulan ini${lowestDiv.delta !== null ? ` (${lowestDiv.delta > 0 ? '+' : ''}${lowestDiv.delta} poin vs bulan lalu)` : ''}.`,
        actionLabel: 'Atur Aksi',
        targetTab: 'goals',
        subTab: 'actions',
        tone: (lowestDiv.score ?? 100) < 70 ? 'attention' : 'positive',
      });
    } else if (unassessedDivs.length > 0) {
      list.push({
        title: 'Mulai Catatan Pertama Bulan Ini',
        evidence: 'Belum ada indikator terukur pada periode berjalan. Catat aktivitas harian atau isi aktual KPI secara bertahap.',
        actionLabel: 'Catat Harian',
        targetTab: 'daily',
        subTab: 'log',
        tone: 'attention',
      });
    }

    if (list.length < 3) {
      list.push({
        title: 'Tinjau Strategi Jangka Panjang bersama AI Advisor',
        evidence: `Kekayaan bersih tercatat ${formatIDR(monthlyFinance.netWorth, true)} · ${activeGoals.length} tujuan aktif.`,
        actionLabel: 'Buka AI Advisor',
        targetTab: 'advisor',
        tone: 'positive',
      });
    }

    return list.slice(0, 3);
  }, [
    activeGoals.length,
    alerts,
    kpiEvaluation.dataCoveragePercent,
    kpiEvaluation.divisions,
    kpiEvaluation.measuredIndicatorsCount,
    kpiEvaluation.totalIndicatorsCount,
    lifeBalance.highPriorityAreas,
    monthlyFinance.netWorth,
  ]);

  const topActions = useMemo(
    () => state.actions.filter((a) => a.isTopPriority && a.status !== 'done').slice(0, 3),
    [state.actions]
  );

  return (
    <div className="space-y-8">
      {/* Executive Greeting & Period Summary */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-teal-600 dark:text-teal-400">
            Executive Life Dashboard · Periode {state.activePeriod}
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Selamat datang, {state.profile.displayName}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Kemajuan bukan kesempurnaan — pantau keseimbangan 7 divisi kehidupan Anda secara utuh.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('daily', 'log')}
            className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Catat Cepat Hari Ini
          </button>
          <button
            type="button"
            onClick={() => onNavigate('advisor')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            AI Advisor
          </button>
        </div>
      </section>

      {/* A. Overall Life Overview — 6 Core Executive Metrics */}
      <section className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Skor Life KPI</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {kpiEvaluation.overallScore !== null ? `${kpiEvaluation.overallScore}%` : '—'}
            </span>
            {kpiEvaluation.delta !== null && (
              <span
                className={`text-xs font-mono tabular-nums ${
                  kpiEvaluation.delta >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {kpiEvaluation.delta >= 0 ? '+' : ''}
                {kpiEvaluation.delta}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Cakupan data {kpiEvaluation.dataCoveragePercent}%
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Life Balance Score</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-teal-700 dark:text-teal-400">
              {lifeBalance.lifeBalanceScore !== null ? `${lifeBalance.lifeBalanceScore}%` : '—'}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {lifeBalance.highPriorityAreas.length} zona prioritas tinggi
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Progres Bulanan</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {monthlyActionProgress !== null ? `${monthlyActionProgress}%` : '—'}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {state.actions.filter((a) => a.status === 'done').length}/{state.actions.length} aksi selesai
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Progres Tahunan</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {annualGoalProgress !== null ? `${annualGoalProgress}%` : '—'}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {annualGoals.length} tujuan tahunan
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Tujuan Aktif</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
              {activeGoals.length}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {state.visions.length} visi 10 tahun
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('analytics', 'warnings')}
          className="text-left rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 hover:border-teal-500/50 transition-colors cursor-pointer"
        >
          <p className="text-xs text-slate-500 dark:text-slate-400">Peringatan Prioritas</p>
          <div className="mt-2 flex items-baseline gap-2">
            <span
              className={`text-2xl font-bold font-mono tabular-nums ${
                activeAlertsCount > 0
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {activeAlertsCount}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {activeAlertsCount > 0 ? 'Ketuk untuk tinjauan' : 'Tidak ada anomali aktif'}
          </p>
        </button>
      </section>

      {/* D. Strategic Insight — Top 3 Things Deserving Attention This Month */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
              3 Fokus Strategis Terpenting Bulan Ini
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Dihitung langsung dari kesenjangan keseimbangan, peringatan dini, dan data KPI aktual Anda.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('advisor')}
            className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-teal-600 dark:text-teal-400 hover:underline whitespace-nowrap cursor-pointer"
          >
            Tinjauan AI Lengkap
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800/80">
          {topThreeInsights.map((ins, idx) => (
            <div
              key={idx}
              className="py-3.5 first:pt-1 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <span className="mt-0.5 font-mono text-xs font-semibold text-teal-600 dark:text-teal-400 tabular-nums">
                  0{idx + 1}
                </span>
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{ins.title}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                    {ins.evidence}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(ins.targetTab, ins.subTab)}
                className="self-start sm:self-center inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 dark:text-teal-400 hover:text-teal-800 dark:hover:text-teal-300 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {ins.actionLabel}
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* C. Visualizations: Radar Chart & Monthly Historical Trend */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Radar Keseimbangan 7 Divisi
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Perbandingan Skor KPI Terukur vs Kepuasan Hidup (skala 0–100)
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics', 'balance')}
              className="text-xs font-medium text-teal-600 dark:text-teal-400 hover:underline whitespace-nowrap cursor-pointer"
            >
              Detail Matriks
            </button>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData} outerRadius="72%">
                <PolarGrid stroke="#334155" strokeOpacity={0.35} />
                <PolarAngleAxis
                  dataKey="division"
                  tick={{ fill: '#94A3B8', fontSize: 11 }}
                />
                <PolarRadiusAxis
                  angle={90}
                  domain={[0, 100]}
                  tick={{ fill: '#64748B', fontSize: 10 }}
                />
                <Radar
                  name="Skor KPI"
                  dataKey="kpi"
                  stroke="#14B8A6"
                  fill="#14B8A6"
                  fillOpacity={0.28}
                  strokeWidth={2}
                />
                <Radar
                  name="Kepuasan Hidup"
                  dataKey="kepuasan"
                  stroke="#38BDF8"
                  fill="#38BDF8"
                  fillOpacity={0.14}
                  strokeWidth={2}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#1E293B',
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                    color: '#F8FAFC',
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex items-center justify-center gap-6 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-teal-500" /> Skor KPI
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-sky-400" /> Kepuasan (×20)
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Tren Kinerja & Keseimbangan Bulanan
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Histori snapshot terkunci beserta periode berjalan (*)
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('analytics', 'history')}
              className="text-xs font-medium text-teal-600 dark:text-teal-400 hover:underline whitespace-nowrap cursor-pointer"
            >
              Histori Lengkap
            </button>
          </div>
          {trendData.length === 0 ? (
            <div className="h-72 flex flex-col items-center justify-center text-center px-4">
              <Compass className="w-8 h-8 text-slate-400 mb-2" />
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Belum ada riwayat bulanan. Kunci snapshot pertama Anda di menu Analytics.
              </p>
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.25} />
                  <XAxis dataKey="period" tick={{ fill: '#94A3B8', fontSize: 11 }} />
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
                    dataKey="kpi"
                    name="Life KPI (%)"
                    stroke="#14B8A6"
                    fill="#14B8A6"
                    fillOpacity={0.18}
                    strokeWidth={2}
                    connectNulls
                  />
                  <Area
                    type="monotone"
                    dataKey="balance"
                    name="Life Balance (%)"
                    stroke="#6366F1"
                    fill="#6366F1"
                    fillOpacity={0.1}
                    strokeWidth={2}
                    connectNulls
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
          <div className="mt-2 flex items-center justify-center gap-6 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-teal-500" /> Life KPI
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-indigo-500" /> Life Balance
            </span>
          </div>
        </div>
      </section>

      {/* B. Seven Life Divisions Performance Grid */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white">
              7 Divisi Kehidupan
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Bobot terkonfigurasi {kpiEvaluation.divisionWeightValidation.total}% · Indikator belum diisi ditampilkan sebagai Belum Dinilai.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('goals', 'kpi')}
            className="text-xs font-medium text-teal-600 dark:text-teal-400 hover:underline whitespace-nowrap cursor-pointer"
          >
            Kelola KPI & Bobot
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {kpiEvaluation.divisions.map((div) => {
            const barWidth = div.score !== null ? Math.min(100, Math.max(0, div.score)) : 0;
            const statusTone =
              div.score === null
                ? 'text-slate-500 dark:text-slate-400'
                : div.score >= 80
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : div.score >= 65
                    ? 'text-teal-600 dark:text-teal-400'
                    : 'text-amber-600 dark:text-amber-400';

            return (
              <div
                key={div.divisionId}
                onClick={() => onNavigate('goals', 'kpi')}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && onNavigate('goals', 'kpi')}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 sm:p-5 hover:border-teal-500/50 transition-colors cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {div.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Bobot {div.weight}% · {div.measuredCount}/{div.totalCount} indikator terukur
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                      {div.score !== null ? `${div.score}%` : '—'}
                    </span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mt-3.5 h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      div.score === null
                        ? 'bg-slate-300 dark:bg-slate-700'
                        : div.score >= 75
                          ? 'bg-teal-500'
                          : div.score >= 60
                            ? 'bg-amber-500'
                            : 'bg-rose-500'
                    }`}
                    style={{ width: `${barWidth}%` }}
                  />
                </div>

                <div className="mt-3 flex items-center justify-between text-xs">
                  <span className={`font-medium ${statusTone}`}>{div.statusLabel}</span>
                  <div className="flex items-center gap-1 font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {div.delta !== null ? (
                      <>
                        {div.trend === 'up' && (
                          <ArrowUpRight className="w-3.5 h-3.5 text-emerald-500" />
                        )}
                        {div.trend === 'down' && (
                          <ArrowDownRight className="w-3.5 h-3.5 text-rose-500" />
                        )}
                        {div.trend === 'stable' && <Minus className="w-3.5 h-3.5 text-slate-400" />}
                        <span
                          className={
                            div.delta > 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : div.delta < 0
                                ? 'text-rose-600 dark:text-rose-400'
                                : ''
                          }
                        >
                          {div.delta > 0 ? '+' : ''}
                          {div.delta} vs bln lalu
                        </span>
                      </>
                    ) : (
                      <span>Target bulanan 100%</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom Split: 3 Top Priorities + Quick Finance & Early Warning Snapshot */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 sm:p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                3 Prioritas Aksi Utama Aktif
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('goals', 'actions')}
              className="text-xs font-medium text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
            >
              Action Planner
            </button>
          </div>
          {topActions.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400 py-4">
              Belum ada aksi prioritas utama aktif. Pilih maksimal 3 prioritas di Action Planner.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {topActions.map((act) => (
                <div key={act.id} className="py-3 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-white">{act.title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Batas waktu {act.deadline} · {act.horizon === 'daily' ? 'Harian' : act.horizon === 'weekly' ? 'Mingguan' : 'Bulanan'}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-teal-600 dark:text-teal-400 shrink-0">
                    {act.status === 'in_progress' ? 'Berjalan' : 'Terjadwal'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 sm:p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              {activeAlertsCount > 0 ? (
                <AlertTriangle className="w-4 h-4 text-amber-500" />
              ) : (
                <ShieldAlert className="w-4 h-4 text-teal-500" />
              )}
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Ringkasan Finansial & Peringatan Dini
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('daily', 'finance')}
              className="text-xs font-medium text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
            >
              Financial Center
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4 py-2 border-b border-slate-100 dark:border-slate-800/80">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Kekayaan Bersih</p>
              <p className="mt-1 text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                {formatIDR(monthlyFinance.netWorth, true)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Arus Kas Bulan Ini</p>
              <p
                className={`mt-1 text-lg font-bold font-mono tabular-nums ${
                  monthlyFinance.netCashFlow >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {monthlyFinance.netCashFlow >= 0 ? '+' : ''}
                {formatIDR(monthlyFinance.netCashFlow, true)}
              </p>
            </div>
          </div>
          <div className="mt-3 space-y-2">
            {alerts.filter((a) => a.status === 'active').slice(0, 2).map((alert) => (
              <div key={alert.id} className="text-xs text-slate-600 dark:text-slate-300">
                <span
                  className={`font-semibold ${
                    alert.severity === 'high'
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  [{alert.severity === 'high' ? 'Tinggi' : 'Perhatian'}]
                </span>{' '}
                {alert.condition}
              </div>
            ))}
            {activeAlertsCount === 0 && (
              <p className="text-xs text-emerald-600 dark:text-emerald-400">
                Seluruh indikator berada dalam batas wajar berdasarkan data tercatat saat ini.
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
