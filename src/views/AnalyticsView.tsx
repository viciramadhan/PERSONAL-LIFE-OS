import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Download,
  Edit3,
  EyeOff,
  FileSpreadsheet,
  Lock,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useLifeOS } from '../context/LifeOSContext';
import { DIVISION_META } from '../data/defaultData';
import { calculatePriorityGap, classifyPriorityGap } from '../engines/lifeBalanceEngine';
import { formatIDR } from '../engines/financialEngine';
import {
  exportLifeDataToJSON,
  exportSnapshotsAndTransactionsToCSV,
} from '../engines/snapshotEngine';
import type { DivisionId } from '../types/lifeos';

interface AnalyticsViewProps {
  initialSubTab?: string;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ initialSubTab }) => {
  const {
    state,
    lifeBalance,
    alerts,
    upsertBalanceAssessment,
    finalizeCurrentMonthSnapshot,
    correctSnapshot,
    setAlertStatus,
    showToast,
  } = useLifeOS();

  const [subTab, setSubTab] = useState<'balance' | 'warnings' | 'history'>(
    (initialSubTab as 'balance' | 'warnings' | 'history') || 'balance'
  );

  useEffect(() => {
    if (initialSubTab === 'balance' || initialSubTab === 'warnings' || initialSubTab === 'history') {
      setSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  // Finalize snapshot note
  const [snapNote, setSnapNote] = useState('');
  const [historyGranularity, setHistoryGranularity] = useState<'monthly' | 'quarterly' | 'annual'>(
    'monthly'
  );

  // Audited correction modal state
  const [correctingPeriod, setCorrectingPeriod] = useState<string | null>(null);
  const [corrField, setCorrField] = useState<
    'overallKpiScore' | 'lifeBalanceScore' | 'totalIncome' | 'totalExpenses' | 'netWorth' | 'summaryNote'
  >('summaryNote');
  const [corrValue, setCorrValue] = useState('');
  const [corrReason, setCorrReason] = useState('');

  const balanceChartData = useMemo(() => {
    return state.divisions.map((div) => {
      const a = state.balanceAssessments.find(
        (x) => x.divisionId === div.id && x.period === state.activePeriod
      );
      return {
        name: div.shortName,
        kepentingan: a?.importance ?? 0,
        kepuasan: a?.satisfaction ?? 0,
        jam: a?.hoursPerWeek ?? 0,
      };
    });
  }, [state.activePeriod, state.balanceAssessments, state.divisions]);

  const historySeries = useMemo(() => {
    const sorted = [...state.snapshots].sort((a, b) => a.period.localeCompare(b.period));
    if (historyGranularity === 'monthly') {
      return sorted.map((s) => ({
        label: s.period,
        kpi: s.overallKpiScore,
        balance: s.lifeBalanceScore,
        netWorthJt: Math.round(s.netWorth / 1_000_000),
      }));
    }

    const groups = new Map<
      string,
      { kpis: number[]; bals: number[]; netWorth: number }
    >();
    for (const s of sorted) {
      const year = s.period.slice(0, 4);
      const month = Number(s.period.slice(5, 7));
      const key =
        historyGranularity === 'quarterly' ? `${year} Q${Math.ceil(month / 3)}` : year;
      const g = groups.get(key) || { kpis: [], bals: [], netWorth: 0 };
      if (s.overallKpiScore !== null) g.kpis.push(s.overallKpiScore);
      if (s.lifeBalanceScore !== null) g.bals.push(s.lifeBalanceScore);
      g.netWorth = s.netWorth;
      groups.set(key, g);
    }

    return Array.from(groups.entries()).map(([label, g]) => ({
      label,
      kpi:
        g.kpis.length > 0
          ? Math.round((g.kpis.reduce((a, b) => a + b, 0) / g.kpis.length) * 10) / 10
          : null,
      balance:
        g.bals.length > 0
          ? Math.round((g.bals.reduce((a, b) => a + b, 0) / g.bals.length) * 10) / 10
          : null,
      netWorthJt: Math.round(g.netWorth / 1_000_000),
    }));
  }, [historyGranularity, state.snapshots]);

  const currentPeriodLocked = useMemo(
    () => state.snapshots.some((s) => s.period === state.activePeriod),
    [state.activePeriod, state.snapshots]
  );

  const triggerDownload = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('success', `Berkas ${filename} berhasil diunduh.`);
  };

  const handleFinalize = () => {
    const res = finalizeCurrentMonthSnapshot(snapNote);
    if (!res.ok) {
      showToast('error', res.error || 'Gagal mengunci snapshot.');
      return;
    }
    setSnapNote('');
  };

  const handleCorrectionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!correctingPeriod) return;
    const val = corrField === 'summaryNote' ? corrValue : Number(corrValue);
    if (corrField !== 'summaryNote' && !Number.isFinite(val)) {
      showToast('error', 'Masukkan nilai angka yang valid.');
      return;
    }
    const res = correctSnapshot(correctingPeriod, corrField, val, corrReason);
    if (!res.ok) {
      showToast('error', res.error || 'Koreksi gagal.');
      return;
    }
    setCorrectingPeriod(null);
    setCorrValue('');
    setCorrReason('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-teal-600 dark:text-teal-400">
            Analisis Keseimbangan, Peringatan Dini & Histori Immutable
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Life Analytics & Reflection
          </h1>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 overflow-x-auto">
          {[
            { id: 'balance', label: 'Life Balance' },
            { id: 'warnings', label: `Early Warning (${alerts.filter((a) => a.status === 'active').length})` },
            { id: 'history', label: 'Histori & Ekspor' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as typeof subTab)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                subTab === t.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: LIFE BALANCE ENGINE */}
      {subTab === 'balance' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Life Balance Matrix · Periode {state.activePeriod}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Rumus Priority Gap = Kepentingan × (6 − Kepuasan). Alat refleksi keputusan — bukan diagnosis psikologis, dan tidak mengharuskan waktu sama rata antar divisi.
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500">Life Balance Score</p>
                <p className="text-xl font-bold font-mono tabular-nums text-teal-600 dark:text-teal-400">
                  {lifeBalance.lifeBalanceScore !== null ? `${lifeBalance.lifeBalanceScore}%` : '—'}
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[640px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-500">
                    <th className="py-2.5 pr-3">Divisi Kehidupan</th>
                    <th className="py-2.5 px-2">Kepentingan (1–5)</th>
                    <th className="py-2.5 px-2">Kepuasan (1–5)</th>
                    <th className="py-2.5 px-2">Alokasi (Jam/Mgg)</th>
                    <th className="py-2.5 px-2 text-right">Priority Gap</th>
                    <th className="py-2.5 pl-3">Klasifikasi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
                  {state.divisions.map((div) => {
                    const existing = state.balanceAssessments.find(
                      (a) => a.divisionId === div.id && a.period === state.activePeriod
                    );
                    const importance = existing?.importance ?? 3;
                    const satisfaction = existing?.satisfaction ?? 3;
                    const hoursPerWeek = existing?.hoursPerWeek ?? 0;
                    const gap = calculatePriorityGap(importance, satisfaction);
                    const cls = classifyPriorityGap(gap);

                    return (
                      <tr key={div.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                        <td className="py-3 pr-3 font-medium text-slate-900 dark:text-white">
                          {div.name}
                        </td>
                        <td className="py-3 px-2">
                          <div className="flex items-center gap-2">
                            <input
                              type="range"
                              min={1}
                              max={5}
                              value={importance}
                              onChange={(e) =>
                                upsertBalanceAssessment(div.id as DivisionId, {
                                  importance: Number(e.target.value),
                                  satisfaction,
                                  hoursPerWeek,
                                  notes: existing?.notes || '',
                                })
                              }
                              className="w-20 accent-teal-600 cursor-pointer"
                            />
                            <span className="font-mono w-4">{importance}</span>
                          </div>
                        </td>
                        <td className="py-3 px-2">
                          <div className="flex items-center gap-2">
                            <input
                              type="range"
                              min={1}
                              max={5}
                              value={satisfaction}
                              onChange={(e) =>
                                upsertBalanceAssessment(div.id as DivisionId, {
                                  importance,
                                  satisfaction: Number(e.target.value),
                                  hoursPerWeek,
                                  notes: existing?.notes || '',
                                })
                              }
                              className="w-20 accent-sky-500 cursor-pointer"
                            />
                            <span className="font-mono w-4">{satisfaction}</span>
                          </div>
                        </td>
                        <td className="py-3 px-2">
                          <input
                            type="number"
                            min={0}
                            max={168}
                            value={hoursPerWeek}
                            onChange={(e) =>
                              upsertBalanceAssessment(div.id as DivisionId, {
                                importance,
                                satisfaction,
                                hoursPerWeek: Math.max(0, Number(e.target.value) || 0),
                                notes: existing?.notes || '',
                              })
                            }
                            className="w-16 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 font-mono text-right text-slate-900 dark:text-white"
                          />
                        </td>
                        <td className="py-3 px-2 text-right font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                          {gap}
                        </td>
                        <td className="py-3 pl-3">
                          <span
                            className={`font-medium ${
                              cls.category === 'high_priority'
                                ? 'text-rose-600 dark:text-rose-400'
                                : cls.category === 'needs_attention'
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {cls.label}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Reflection Callouts: Excessive vs Insufficient Attention */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Area Penting yang Kurang Mendapat Perhatian
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-3">
                Kepentingan tinggi (≥4) dengan Priority Gap besar atau jam mingguan minim.
              </p>
              {lifeBalance.underAttendedImportantAreas.length === 0 ? (
                <p className="text-xs text-emerald-600 dark:text-emerald-400">
                  Tidak ada area penting yang terdeteksi kekurangan perhatian saat ini.
                </p>
              ) : (
                <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                  {lifeBalance.underAttendedImportantAreas.map((a) => (
                    <li key={a.divisionId} className="flex items-center justify-between">
                      <span>{a.divisionName}</span>
                      <span className="font-mono text-rose-600 dark:text-rose-400">
                        Gap {a.priorityGap} · {a.hoursPerWeek} jam/mgg
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Area dengan Konsentrasi Waktu Sangat Dominan
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 mb-3">
                Total waktu tercatat: {lifeBalance.totalTrackedHours} jam/minggu. Evaluasi apakah distribusi ini selaras dengan fase hidup Anda.
              </p>
              {lifeBalance.excessiveAttentionAreas.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Distribusi waktu relatif proporsional terhadap kepentingan yang Anda tetapkan.
                </p>
              ) : (
                <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                  {lifeBalance.excessiveAttentionAreas.map((a) => (
                    <li key={a.divisionId} className="flex items-center justify-between">
                      <span>{a.divisionName}</span>
                      <span className="font-mono text-amber-600 dark:text-amber-400">
                        {a.hoursPerWeek} jam/mgg ({a.timeSharePercent}%)
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Charts: Importance vs Satisfaction & Time Allocation */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">
                Kepentingan vs Kepuasan (Skala 1–5)
              </h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={balanceChartData} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.25} />
                    <XAxis dataKey="name" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                    <YAxis domain={[0, 5]} tick={{ fill: '#94A3B8', fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        borderColor: '#1E293B',
                        borderRadius: '0.75rem',
                        fontSize: '12px',
                        color: '#F8FAFC',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="kepentingan" name="Kepentingan" fill="#0F766E" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="kepuasan" name="Kepuasan" fill="#38BDF8" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-4">
                Alokasi Waktu Mingguan (Jam / Minggu)
              </h3>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={balanceChartData} margin={{ top: 5, right: 10, left: -16, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.25} />
                    <XAxis dataKey="name" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                    <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        borderColor: '#1E293B',
                        borderRadius: '0.75rem',
                        fontSize: '12px',
                        color: '#F8FAFC',
                      }}
                    />
                    <Bar dataKey="jam" name="Jam / Minggu" fill="#14B8A6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: LIFE EARLY WARNING SYSTEM */}
      {subTab === 'warnings' && (
        <div className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Sistem pemantau pola lintas bulan. Peringatan menandai korelasi data untuk refleksi — bukan klaim sebab-akibat mutlak.
          </p>
          {alerts.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-8 text-center">
              <ShieldCheck className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                Tidak ada sinyal peringatan dini yang terpicu bulan ini
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Lanjutkan pencatatan rutin agar sistem dapat menjaga keseimbangan jangka panjang Anda.
              </p>
            </div>
          ) : (
            alerts.map((alert) => (
              <div
                key={alert.id}
                className={`rounded-2xl border p-5 transition-opacity ${
                  alert.status === 'dismissed'
                    ? 'opacity-55 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs">
                      <AlertTriangle
                        className={`w-4 h-4 ${
                          alert.severity === 'high' ? 'text-rose-500' : 'text-amber-500'
                        }`}
                      />
                      <span
                        className={`font-semibold ${
                          alert.severity === 'high'
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        Tingkat {alert.severity === 'high' ? 'Tinggi' : 'Menengah'}
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="text-slate-500">
                        {alert.divisionId ? DIVISION_META[alert.divisionId]?.name : 'Lintas Divisi'}
                      </span>
                      <span className="text-slate-400">·</span>
                      <span className="text-slate-500">
                        Status:{' '}
                        {alert.status === 'active'
                          ? 'Aktif'
                          : alert.status === 'acknowledged'
                            ? 'Dipahami'
                            : 'Diabaikan'}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                      {alert.condition}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {alert.status !== 'acknowledged' && (
                      <button
                        type="button"
                        onClick={() => setAlertStatus(alert.id, 'acknowledged')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" /> Dipahami
                      </button>
                    )}
                    {alert.status !== 'dismissed' ? (
                      <button
                        type="button"
                        onClick={() => setAlertStatus(alert.id, 'dismissed')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <EyeOff className="w-3.5 h-3.5" /> Tutup
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setAlertStatus(alert.id, 'active')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs text-teal-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Aktifkan
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="space-y-1">
                    <p className="font-semibold text-slate-700 dark:text-slate-300">Data Pendukung</p>
                    <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                      {alert.supportingData}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="font-semibold text-slate-700 dark:text-slate-300">
                      Kemungkinan Penjelasan (Non-Kausal)
                    </p>
                    <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                      {alert.possibleExplanations}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="font-semibold text-slate-700 dark:text-slate-300">Tinjauan Disarankan</p>
                    <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                      {alert.suggestedReview}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="font-semibold text-teal-700 dark:text-teal-400">
                      Langkah Berikut yang Disarankan
                    </p>
                    <p className="text-slate-700 dark:text-slate-200 leading-relaxed">
                      {alert.recommendedNextAction}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 3: IMMUTABLE LIFE HISTORY, AUDITED CORRECTIONS & EXPORT */}
      {subTab === 'history' && (
        <div className="space-y-6">
          {/* Lock Current Month & Export Controls */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Finalisasi Snapshot Bulanan ({state.activePeriod})
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Snapshot yang sudah dikunci bersifat immutable (tidak dapat ditimpa duplikat), kecuali melalui Koreksi Beraudit.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    triggerDownload(
                      `personal-life-os-${state.activePeriod}.csv`,
                      exportSnapshotsAndTransactionsToCSV(state),
                      'text/csv;charset=utf-8;'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" /> Ekspor CSV
                </button>
                <button
                  type="button"
                  onClick={() =>
                    triggerDownload(
                      `personal-life-os-${state.activePeriod}.json`,
                      exportLifeDataToJSON(state),
                      'application/json'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Ekspor JSON
                </button>
              </div>
            </div>

            {currentPeriodLocked ? (
              <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400">
                <Lock className="w-4 h-4" />
                Snapshot periode {state.activePeriod} sudah dikunci permanen. Duplikasi penguncian dicegah otomatis.
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={snapNote}
                  onChange={(e) => setSnapNote(e.target.value)}
                  placeholder="Catatan refleksi penutup bulan ini (opsional)..."
                  className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-xs text-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={handleFinalize}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium whitespace-nowrap cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" /> Kunci Snapshot {state.activePeriod}
                </button>
              </div>
            )}
          </div>

          {/* Multi-Horizon Comparison Chart */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Perbandingan Historis (KPI, Keseimbangan & Kekayaan Bersih)
              </h3>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                {[
                  { id: 'monthly', label: 'Bulanan' },
                  { id: 'quarterly', label: 'Kuartalan' },
                  { id: 'annual', label: 'Tahunan' },
                ].map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setHistoryGranularity(g.id as typeof historyGranularity)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                      historyGranularity === g.id
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            {historySeries.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-500">
                Belum ada snapshot historis yang terkunci.
              </p>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={historySeries} margin={{ top: 5, right: 16, left: -12, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.25} />
                    <XAxis dataKey="label" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                    <YAxis yAxisId="left" domain={[0, 100]} tick={{ fill: '#94A3B8', fontSize: 11 }} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0F172A',
                        borderColor: '#1E293B',
                        borderRadius: '0.75rem',
                        fontSize: '12px',
                        color: '#F8FAFC',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Line
                      yAxisId="left"
                      type="monotone"
                      dataKey="kpi"
                      name="Life KPI (%)"
                      stroke="#14B8A6"
                      strokeWidth={2}
                      connectNulls
                    />
                    <Line
                      yAxisId="left"
                      type="monotone"
                      dataKey="balance"
                      name="Life Balance (%)"
                      stroke="#6366F1"
                      strokeWidth={2}
                      connectNulls
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="netWorthJt"
                      name="Net Worth (Juta Rp)"
                      stroke="#F59E0B"
                      strokeWidth={2}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Locked Snapshots Table */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
              Arsip Snapshot Bulanan Terkunci ({state.snapshots.length})
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[660px] text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                    <th className="py-2 pr-3">Periode</th>
                    <th className="py-2 px-2 text-right">Life KPI</th>
                    <th className="py-2 px-2 text-right">Balance</th>
                    <th className="py-2 px-2 text-right">Cakupan</th>
                    <th className="py-2 px-2 text-right">Net Worth</th>
                    <th className="py-2 px-2 text-right">Tabungan</th>
                    <th className="py-2 pl-3 text-right">Aksi Audit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {[...state.snapshots].reverse().map((s) => (
                    <tr key={s.period}>
                      <td className="py-3 pr-3 font-mono font-semibold text-slate-900 dark:text-white">
                        {s.period}
                        {s.correctionCount > 0 && (
                          <span className="ml-1.5 text-[10px] font-sans text-amber-600 dark:text-amber-400">
                            (Dikoreksi {s.correctionCount}x)
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-2 text-right font-mono tabular-nums">
                        {s.overallKpiScore !== null ? `${s.overallKpiScore}%` : '—'}
                      </td>
                      <td className="py-3 px-2 text-right font-mono tabular-nums">
                        {s.lifeBalanceScore !== null ? `${s.lifeBalanceScore}%` : '—'}
                      </td>
                      <td className="py-3 px-2 text-right font-mono tabular-nums">
                        {s.dataCoveragePercent}%
                      </td>
                      <td className="py-3 px-2 text-right font-mono tabular-nums">
                        {formatIDR(s.netWorth, true)}
                      </td>
                      <td className="py-3 px-2 text-right font-mono tabular-nums">
                        {s.savingsRatio !== null ? `${s.savingsRatio}%` : '—'}
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setCorrectingPeriod(s.period);
                            setCorrField('summaryNote');
                            setCorrValue(s.summaryNote || '');
                            setCorrReason('');
                          }}
                          className="inline-flex items-center gap-1 text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Koreksi Beraudit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {correctingPeriod && (
              <form
                onSubmit={handleCorrectionSubmit}
                className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3"
              >
                <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                  Alur Koreksi Historis Beraudit — Periode {correctingPeriod}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <select
                    value={corrField}
                    onChange={(e) => setCorrField(e.target.value as typeof corrField)}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="summaryNote">Catatan Ringkasan</option>
                    <option value="netWorth">Kekayaan Bersih (Rp)</option>
                    <option value="totalIncome">Total Pemasukan (Rp)</option>
                    <option value="totalExpenses">Total Pengeluaran (Rp)</option>
                    <option value="overallKpiScore">Skor Life KPI (%)</option>
                    <option value="lifeBalanceScore">Skor Life Balance (%)</option>
                  </select>
                  <input
                    type={corrField === 'summaryNote' ? 'text' : 'number'}
                    step="any"
                    value={corrValue}
                    onChange={(e) => setCorrValue(e.target.value)}
                    placeholder="Nilai baru..."
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                  />
                  <input
                    type="text"
                    value={corrReason}
                    onChange={(e) => setCorrReason(e.target.value)}
                    placeholder="Alasan koreksi wajib (min. 5 huruf)..."
                    className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setCorrectingPeriod(null)}
                    className="px-3 py-1.5 text-xs text-slate-500 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-medium cursor-pointer"
                  >
                    Simpan Koreksi & Catat Audit
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Append-Only Audit Records Log */}
          {state.auditRecords.length > 0 && (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
                Rekam Audit Perubahan Historis (Permanen)
              </h3>
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                {state.auditRecords.map((rec) => (
                  <div key={rec.id} className="py-2.5 space-y-0.5">
                    <p className="font-medium text-slate-900 dark:text-white">
                      Periode {rec.snapshotId} · Bidang <span className="font-mono">{rec.fieldPath}</span>:{' '}
                      <span className="text-slate-500">{rec.oldValue}</span> →{' '}
                      <span className="text-teal-600 dark:text-teal-400">{rec.newValue}</span>
                    </p>
                    <p className="text-slate-500">
                      Alasan: {rec.reason} · {new Date(rec.createdAt).toLocaleString('id-ID')}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
