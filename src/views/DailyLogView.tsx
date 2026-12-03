import React, { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  Plus,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
  Zap,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useLifeOS } from '../context/LifeOSContext';
import { DIVISION_META, QUICK_LOG_TEMPLATES } from '../data/defaultData';
import {
  computeFinancialSummary,
  formatIDR,
  type FinancialReportScope,
} from '../engines/financialEngine';
import type { DivisionId, TransactionType } from '../types/lifeos';

interface DailyLogViewProps {
  initialSubTab?: string;
}

export const DailyLogView: React.FC<DailyLogViewProps> = ({ initialSubTab }) => {
  const {
    state,
    addDailyLog,
    deleteDailyLog,
    addTransaction,
    deleteTransaction,
    updateFinanceState,
    showToast,
  } = useLifeOS();

  const [subTab, setSubTab] = useState<'log' | 'finance'>(
    initialSubTab === 'finance' ? 'finance' : 'log'
  );

  useEffect(() => {
    if (initialSubTab === 'log' || initialSubTab === 'finance') {
      setSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  // --- Quick Daily Log State ---
  const todayStr = `${state.activePeriod}-02`;
  const [logDate, setLogDate] = useState(todayStr);
  const [logTime, setLogTime] = useState('08:00');
  const [logDivision, setLogDivision] = useState<DivisionId>('health');
  const [logCategory, setLogCategory] = useState('Aktivitas Fisik');
  const [logTitle, setLogTitle] = useState('');
  const [logNum, setLogNum] = useState('');
  const [logUnit, setLogUnit] = useState('menit');
  const [logMood, setLogMood] = useState(4);
  const [logSat, setLogSat] = useState(4);
  const [logNotes, setLogNotes] = useState('');
  const [logPhoto, setLogPhoto] = useState<string | undefined>(undefined);
  const [logSummaryScope, setLogSummaryScope] = useState<'daily' | 'weekly' | 'monthly'>('monthly');

  // --- Financial Center State ---
  const [finScope, setFinScope] = useState<FinancialReportScope>('monthly');
  const [txType, setTxType] = useState<TransactionType>('expense');
  const [txCategory, setTxCategory] = useState('Kebutuhan Pokok');
  const [txAmount, setTxAmount] = useState('');
  const [txDate, setTxDate] = useState(todayStr);
  const [txNotes, setTxNotes] = useState('');
  const [newCategoryName, setNewCategoryName] = useState('');

  // Balance Sheet quick add state
  const [assetName, setAssetName] = useState('');
  const [assetValue, setAssetValue] = useState('');
  const [debtName, setDebtName] = useState('');
  const [debtBalance, setDebtBalance] = useState('');
  const [debtMonthly, setDebtMonthly] = useState('');
  const [fgName, setFgName] = useState('');
  const [fgTarget, setFgTarget] = useState('');
  const [fgCurrent, setFgCurrent] = useState('');

  const financialSummary = useMemo(
    () =>
      computeFinancialSummary(
        state.transactions,
        state.financeState,
        state.activePeriod,
        finScope
      ),
    [state.transactions, state.financeState, state.activePeriod, finScope]
  );

  const filteredLogs = useMemo(() => {
    if (logSummaryScope === 'daily') {
      return state.dailyLogs.filter((l) => l.date === logDate);
    }
    if (logSummaryScope === 'weekly') {
      return state.dailyLogs.slice(0, 14);
    }
    return state.dailyLogs.filter((l) => l.date.startsWith(state.activePeriod));
  }, [logDate, logSummaryScope, state.activePeriod, state.dailyLogs]);

  const avgMood = useMemo(() => {
    if (filteredLogs.length === 0) return null;
    return (
      Math.round(
        (filteredLogs.reduce((a, l) => a + l.mood, 0) / filteredLogs.length) * 10
      ) / 10
    );
  }, [filteredLogs]);

  const avgSat = useMemo(() => {
    if (filteredLogs.length === 0) return null;
    return (
      Math.round(
        (filteredLogs.reduce((a, l) => a + l.satisfaction, 0) / filteredLogs.length) * 10
      ) / 10
    );
  }, [filteredLogs]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxDim = 320;
        const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
        canvas.width = Math.round(img.width * ratio);
        canvas.height = Math.round(img.height * ratio);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          setLogPhoto(canvas.toDataURL('image/jpeg', 0.72));
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleQuickLogSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!logTitle.trim()) {
      showToast('error', 'Isi ringkasan aktivitas terlebih dahulu.');
      return;
    }
    addDailyLog({
      date: logDate,
      time: logTime,
      divisionId: logDivision,
      category: logCategory.trim() || 'Aktivitas',
      title: logTitle.trim(),
      numericValue: logNum === '' ? null : Number(logNum),
      unit: logNum === '' ? undefined : logUnit.trim() || 'unit',
      mood: logMood,
      satisfaction: logSat,
      notes: logNotes.trim(),
      photoThumbnail: logPhoto,
    });
    setLogTitle('');
    setLogNum('');
    setLogNotes('');
    setLogPhoto(undefined);
  };

  const handleTemplateTap = (tpl: (typeof QUICK_LOG_TEMPLATES)[number]) => {
    addDailyLog({
      date: logDate,
      time: new Date().toTimeString().slice(0, 5),
      divisionId: tpl.divisionId,
      category: tpl.category,
      title: tpl.title,
      numericValue: tpl.numericValue,
      unit: tpl.unit,
      mood: tpl.mood,
      satisfaction: tpl.satisfaction,
      notes: 'Dicatat lewat template cepat 1-ketuk.',
    });
  };

  const availableCategories =
    txType === 'income'
      ? state.financeState.customIncomeCategories
      : state.financeState.customExpenseCategories;

  const handleAddTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = Number(txAmount);
    const res = addTransaction({
      type: txType,
      category: txCategory || availableCategories[0] || 'Lainnya',
      amount: amountNum,
      date: txDate,
      notes: txNotes.trim(),
    });
    if (!res.ok) {
      showToast('error', res.error || 'Gagal mencatat transaksi.');
      return;
    }
    setTxAmount('');
    setTxNotes('');
  };

  const handleAddCustomCategory = () => {
    const clean = newCategoryName.trim();
    if (!clean) return;
    updateFinanceState((prev) => {
      if (txType === 'income') {
        if (prev.customIncomeCategories.includes(clean)) return prev;
        return { ...prev, customIncomeCategories: [...prev.customIncomeCategories, clean] };
      }
      if (prev.customExpenseCategories.includes(clean)) return prev;
      return { ...prev, customExpenseCategories: [...prev.customExpenseCategories, clean] };
    });
    setTxCategory(clean);
    setNewCategoryName('');
    showToast('success', `Kategori "${clean}" ditambahkan.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-teal-600 dark:text-teal-400">
            Pencatatan Harian & Arus Kas Pribadi
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Daily Life Log & Financial Center
          </h1>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80">
          <button
            type="button"
            onClick={() => setSubTab('log')}
            className={`px-4 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'log'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Daily Life Log
          </button>
          <button
            type="button"
            onClick={() => setSubTab('finance')}
            className={`px-4 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'finance'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Financial Center
          </button>
        </div>
      </div>

      {/* SUBTAB 1: DAILY LIFE LOG */}
      {subTab === 'log' && (
        <div className="space-y-6">
          {/* 1-Tap Quick Templates */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5">
            <div className="flex items-center gap-2 mb-3">
              <Zap className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Catat 1-Ketuk (Template Cepat)
              </h2>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {QUICK_LOG_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleTemplateTap(tpl)}
                  className="text-left rounded-xl border border-slate-200 dark:border-slate-800 hover:border-teal-500/60 bg-slate-50/70 dark:bg-slate-950/60 p-3 transition-colors cursor-pointer"
                >
                  <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                    {tpl.label}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    {DIVISION_META[tpl.divisionId].shortName} · {tpl.numericValue} {tpl.unit}
                  </p>
                </button>
              ))}
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Simple Fast Entry Form */}
            <form
              onSubmit={handleQuickLogSubmit}
              className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 space-y-4 h-fit"
            >
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Catat Aktivitas Baru
              </h2>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Tanggal</label>
                  <input
                    type="date"
                    value={logDate}
                    onChange={(e) => setLogDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Waktu</label>
                  <input
                    type="time"
                    value={logTime}
                    onChange={(e) => setLogTime(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Divisi Kehidupan</label>
                  <select
                    value={logDivision}
                    onChange={(e) => setLogDivision(e.target.value as DivisionId)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                  >
                    {state.divisions.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.shortName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Kategori</label>
                  <input
                    type="text"
                    value={logCategory}
                    onChange={(e) => setLogCategory(e.target.value)}
                    placeholder="Olahraga, Belajar..."
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-500 mb-1">Aktivitas</label>
                <input
                  type="text"
                  value={logTitle}
                  onChange={(e) => setLogTitle(e.target.value)}
                  placeholder="Apa yang Anda lakukan hari ini?"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Capaian Angka (Opsional)</label>
                  <input
                    type="number"
                    step="any"
                    value={logNum}
                    onChange={(e) => setLogNum(e.target.value)}
                    placeholder="Contoh: 30"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Satuan</label>
                  <input
                    type="text"
                    value={logUnit}
                    onChange={(e) => setLogUnit(e.target.value)}
                    placeholder="menit, jam, halaman"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="flex justify-between text-xs text-slate-500 mb-1">
                    <span>Suasana Hati</span>
                    <span className="font-mono">{logMood}/5</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={logMood}
                    onChange={(e) => setLogMood(Number(e.target.value))}
                    className="w-full accent-teal-600"
                  />
                </div>
                <div>
                  <div className="flex justify-between text-xs text-slate-500 mb-1">
                    <span>Kepuasan</span>
                    <span className="font-mono">{logSat}/5</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    value={logSat}
                    onChange={(e) => setLogSat(Number(e.target.value))}
                    className="w-full accent-teal-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-500 mb-1">Catatan Singkat (Opsional)</label>
                <textarea
                  rows={2}
                  value={logNotes}
                  onChange={(e) => setLogNotes(e.target.value)}
                  placeholder="Refleksi singkat..."
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <label className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 hover:text-teal-600 cursor-pointer">
                  <Camera className="w-4 h-4" />
                  <span>{logPhoto ? 'Foto Bukti Terpasang' : 'Foto Bukti (Opsional)'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium cursor-pointer"
                >
                  Simpan Log
                </button>
              </div>
            </form>

            {/* Activity Summary & Timeline */}
            <div className="lg:col-span-7 space-y-4">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    Ringkasan Aktivitas
                  </h2>
                  <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                    {[
                      { id: 'daily', label: 'Harian' },
                      { id: 'weekly', label: 'Mingguan' },
                      { id: 'monthly', label: 'Bulanan' },
                    ].map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setLogSummaryScope(s.id as typeof logSummaryScope)}
                        className={`px-2.5 py-1 rounded-md text-xs font-medium cursor-pointer ${
                          logSummaryScope === s.id
                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                            : 'text-slate-500'
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <p className="text-xs text-slate-500">Total Entri</p>
                    <p className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                      {filteredLogs.length}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Rata-rata Mood</p>
                    <p className="text-xl font-bold font-mono tabular-nums text-teal-600 dark:text-teal-400 mt-0.5">
                      {avgMood !== null ? `${avgMood}/5` : '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Rata-rata Kepuasan</p>
                    <p className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                      {avgSat !== null ? `${avgSat}/5` : '—'}
                    </p>
                  </div>
                </div>

                {filteredLogs.length === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                    Belum ada catatan pada rentang waktu ini. Gunakan tombol template cepat di atas untuk mencatat dalam 1 ketukan.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800/80 mt-2">
                    {filteredLogs.map((log) => (
                      <div key={log.id} className="py-3.5 flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          {log.photoThumbnail && (
                            <img
                              src={log.photoThumbnail}
                              alt={log.title}
                              referrerPolicy="no-referrer"
                              className="w-12 h-12 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                            />
                          )}
                          <div>
                            <p className="text-sm font-medium text-slate-900 dark:text-white">
                              {log.title}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              {log.date} · {log.time} · {DIVISION_META[log.divisionId]?.shortName} ·{' '}
                              {log.category}
                              {log.numericValue !== null && log.numericValue !== undefined
                                ? ` · ${log.numericValue} ${log.unit || ''}`
                                : ''}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              Mood {log.mood}/5 · Kepuasan {log.satisfaction}/5
                              {log.notes ? ` — ${log.notes}` : ''}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteDailyLog(log.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer shrink-0"
                          title="Hapus catatan"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: FINANCIAL CENTER */}
      {subTab === 'finance' && (
        <div className="space-y-6">
          {/* Period Scope Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Laporan Keuangan: <strong className="text-slate-900 dark:text-white">{financialSummary.periodLabel}</strong> · Pemisahan kapasitas penghasilan & pengelolaan kas
            </p>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              {[
                { id: 'monthly', label: 'Bulanan' },
                { id: 'quarterly', label: 'Kuartalan' },
                { id: 'annual', label: 'Tahunan' },
                { id: 'all', label: 'Semua' },
              ].map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setFinScope(sc.id as FinancialReportScope)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                    finScope === sc.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  {sc.label}
                </button>
              ))}
            </div>
          </div>

          {/* 8 Key Financial Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4">
              <p className="text-xs text-slate-500 flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-500" /> Total Pemasukan
              </p>
              <p className="mt-1.5 text-lg font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                {formatIDR(financialSummary.totalIncome, true)}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">Kapasitas penghasilan</p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4">
              <p className="text-xs text-slate-500 flex items-center gap-1">
                <TrendingDown className="w-3.5 h-3.5 text-rose-500" /> Total Pengeluaran
              </p>
              <p className="mt-1.5 text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                {formatIDR(financialSummary.totalExpenses, true)}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Cicilan utang: {formatIDR(financialSummary.totalDebtPayments, true)}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4">
              <p className="text-xs text-slate-500">Arus Kas Bersih</p>
              <p
                className={`mt-1.5 text-lg font-bold font-mono tabular-nums ${
                  financialSummary.netCashFlow >= 0
                    ? 'text-teal-600 dark:text-teal-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {financialSummary.netCashFlow >= 0 ? '+' : ''}
                {formatIDR(financialSummary.netCashFlow, true)}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Rasio Tabungan:{' '}
                {financialSummary.savingsRatio !== null ? `${financialSummary.savingsRatio}%` : '—'}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4">
              <p className="text-xs text-slate-500 flex items-center gap-1">
                <Wallet className="w-3.5 h-3.5 text-teal-500" /> Kekayaan Bersih
              </p>
              <p className="mt-1.5 text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                {formatIDR(financialSummary.netWorth, true)}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Aset {formatIDR(financialSummary.totalAssets, true)} · Utang{' '}
                {formatIDR(financialSummary.totalLiabilities, true)}
              </p>
            </div>
          </div>

          {/* Transaction Entry & Expense Category Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={handleAddTransaction}
              className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 space-y-3.5 h-fit"
            >
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Catat Transaksi Keuangan
              </h2>

              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'income', label: 'Pemasukan' },
                  { id: 'expense', label: 'Pengeluaran' },
                  { id: 'saving', label: 'Tabungan/Invest' },
                  { id: 'debt_payment', label: 'Bayar Utang' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      const next = t.id as TransactionType;
                      setTxType(next);
                      const cats =
                        next === 'income'
                          ? state.financeState.customIncomeCategories
                          : state.financeState.customExpenseCategories;
                      setTxCategory(cats[0] || 'Lainnya');
                    }}
                    className={`py-2 px-3 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      txType === t.id
                        ? 'border-teal-500 bg-teal-500/10 text-teal-700 dark:text-teal-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Kategori</label>
                  <select
                    value={txCategory}
                    onChange={(e) => setTxCategory(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                  >
                    {availableCategories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Tanggal</label>
                  <input
                    type="date"
                    value={txDate}
                    onChange={(e) => setTxDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-500 mb-1">Nominal (Rp)</label>
                <input
                  type="number"
                  min={1}
                  value={txAmount}
                  onChange={(e) => setTxAmount(e.target.value)}
                  placeholder="Contoh: 1500000"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-500 mb-1">Catatan</label>
                <input
                  type="text"
                  value={txNotes}
                  onChange={(e) => setTxNotes(e.target.value)}
                  placeholder="Keterangan singkat..."
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium cursor-pointer"
              >
                Simpan Transaksi
              </button>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="Tambah kategori kustom..."
                  className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={handleAddCustomCategory}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  + Kategori
                </button>
              </div>
            </form>

            <div className="lg:col-span-7 space-y-4">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
                  Distribusi Pengeluaran & Aliran Keluar
                </h3>
                {financialSummary.expenseByCategory.length === 0 ? (
                  <p className="py-10 text-center text-xs text-slate-500">
                    Belum ada transaksi pengeluaran pada periode ini.
                  </p>
                ) : (
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={financialSummary.expenseByCategory.slice(0, 6)}
                        layout="vertical"
                        margin={{ top: 4, right: 20, left: 20, bottom: 4 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.2} />
                        <XAxis
                          type="number"
                          tickFormatter={(v) => formatIDR(Number(v), true)}
                          tick={{ fill: '#94A3B8', fontSize: 10 }}
                        />
                        <YAxis
                          type="category"
                          dataKey="category"
                          width={110}
                          tick={{ fill: '#94A3B8', fontSize: 11 }}
                        />
                        <Tooltip
                          formatter={(val) => formatIDR(Number(val))}
                          contentStyle={{
                            backgroundColor: '#0F172A',
                            borderColor: '#1E293B',
                            borderRadius: '0.75rem',
                            fontSize: '12px',
                            color: '#F8FAFC',
                          }}
                        />
                        <Bar dataKey="amount" fill="#14B8A6" radius={[0, 6, 6, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              {/* Recent Transactions List */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-2">
                  Riwayat Transaksi ({state.transactions.length})
                </h3>
                <div className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-64 overflow-y-auto">
                  {state.transactions.slice(0, 20).map((tx) => (
                    <div key={tx.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-medium text-slate-900 dark:text-white">
                          {tx.category}
                          {tx.notes ? ` — ${tx.notes}` : ''}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {tx.date} ·{' '}
                          {tx.type === 'income'
                            ? 'Pemasukan'
                            : tx.type === 'expense'
                              ? 'Pengeluaran'
                              : tx.type === 'saving'
                                ? 'Tabungan'
                                : 'Cicilan Utang'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-xs font-mono font-semibold tabular-nums ${
                            tx.type === 'income'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : tx.type === 'saving'
                                ? 'text-teal-600 dark:text-teal-400'
                                : 'text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {tx.type === 'income' ? '+' : '-'}
                          {formatIDR(tx.amount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => deleteTransaction(tx.id)}
                          className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Emergency Fund, Assets, Liabilities & Financial Goals */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Emergency Fund + Assets */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Dana Darurat & Aset
                  </h3>
                  <span className="text-xs font-mono text-teal-600 dark:text-teal-400">
                    {financialSummary.emergencyFundProgressPercent}%
                  </span>
                </div>
                <div className="mt-2 h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-teal-500 rounded-full"
                    style={{ width: `${financialSummary.emergencyFundProgressPercent}%` }}
                  />
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] text-slate-400">Dana Darurat Saat Ini</label>
                    <input
                      type="number"
                      value={state.financeState.emergencyFundCurrent}
                      onChange={(e) =>
                        updateFinanceState((p) => ({
                          ...p,
                          emergencyFundCurrent: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400">Target Dana Darurat</label>
                    <input
                      type="number"
                      value={state.financeState.emergencyFundTarget}
                      onChange={(e) =>
                        updateFinanceState((p) => ({
                          ...p,
                          emergencyFundTarget: Math.max(0, Number(e.target.value) || 0),
                        }))
                      }
                      className="mt-1 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <p className="text-xs font-medium text-slate-500">Daftar Aset</p>
                {state.financeState.assets.map((a) => (
                  <div key={a.id} className="flex items-center justify-between text-xs">
                    <span className="text-slate-700 dark:text-slate-300 truncate">{a.name}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono tabular-nums text-slate-900 dark:text-white">
                        {formatIDR(a.value, true)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateFinanceState((p) => ({
                            ...p,
                            assets: p.assets.filter((x) => x.id !== a.id),
                          }))
                        }
                        className="text-slate-400 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
                <div className="flex gap-1.5 pt-2">
                  <input
                    type="text"
                    value={assetName}
                    onChange={(e) => setAssetName(e.target.value)}
                    placeholder="Nama aset"
                    className="flex-1 min-w-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 text-xs text-slate-900 dark:text-white"
                  />
                  <input
                    type="number"
                    value={assetValue}
                    onChange={(e) => setAssetValue(e.target.value)}
                    placeholder="Nilai Rp"
                    className="w-24 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!assetName.trim() || Number(assetValue) <= 0) return;
                      updateFinanceState((p) => ({
                        ...p,
                        assets: [
                          ...p.assets,
                          {
                            id: `ast-${Date.now()}`,
                            name: assetName.trim(),
                            category: 'Aset',
                            value: Number(assetValue),
                          },
                        ],
                      }));
                      setAssetName('');
                      setAssetValue('');
                    }}
                    className="p-1.5 rounded-lg bg-teal-600 text-white cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Liabilities & Debt Management */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Liabilitas & Manajemen Utang
                </h3>
                <span className="text-xs font-mono text-rose-500">
                  {formatIDR(financialSummary.totalLiabilities, true)}
                </span>
              </div>
              <div className="space-y-2.5">
                {state.financeState.liabilities.map((l) => (
                  <div
                    key={l.id}
                    className="flex items-start justify-between text-xs pb-2 border-b border-slate-100 dark:border-slate-800/70 last:border-0"
                  >
                    <div>
                      <p className="font-medium text-slate-900 dark:text-white">{l.name}</p>
                      <p className="text-[11px] text-slate-500">
                        Cicilan {formatIDR(l.monthlyPayment, true)}/bln · Bunga {l.interestRate}%
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono tabular-nums text-slate-900 dark:text-white">
                        {formatIDR(l.balance, true)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateFinanceState((p) => ({
                            ...p,
                            liabilities: p.liabilities.filter((x) => x.id !== l.id),
                          }))
                        }
                        className="text-slate-400 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-1.5 pt-2">
                <input
                  type="text"
                  value={debtName}
                  onChange={(e) => setDebtName(e.target.value)}
                  placeholder="Utang"
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 text-xs text-slate-900 dark:text-white"
                />
                <input
                  type="number"
                  value={debtBalance}
                  onChange={(e) => setDebtBalance(e.target.value)}
                  placeholder="Sisa Rp"
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
                />
                <div className="flex gap-1">
                  <input
                    type="number"
                    value={debtMonthly}
                    onChange={(e) => setDebtMonthly(e.target.value)}
                    placeholder="Cicilan"
                    className="w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!debtName.trim() || Number(debtBalance) <= 0) return;
                      updateFinanceState((p) => ({
                        ...p,
                        liabilities: [
                          ...p.liabilities,
                          {
                            id: `lia-${Date.now()}`,
                            name: debtName.trim(),
                            category: 'Utang',
                            balance: Number(debtBalance),
                            monthlyPayment: Number(debtMonthly) || 0,
                            interestRate: 0,
                          },
                        ],
                      }));
                      setDebtName('');
                      setDebtBalance('');
                      setDebtMonthly('');
                    }}
                    className="p-1.5 rounded-lg bg-teal-600 text-white cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Financial Goals */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Target Finansial ({financialSummary.financialGoalProgressPercent}%)
                </h3>
              </div>
              <div className="space-y-3">
                {state.financeState.financialGoals.map((fg) => {
                  const pct =
                    fg.targetAmount > 0
                      ? Math.min(100, Math.round((fg.currentAmount / fg.targetAmount) * 100))
                      : 0;
                  return (
                    <div key={fg.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-900 dark:text-white truncate">
                          {fg.name}
                        </span>
                        <span className="font-mono text-teal-600 dark:text-teal-400">{pct}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div className="h-full bg-teal-500 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                      <p className="text-[11px] font-mono text-slate-500">
                        {formatIDR(fg.currentAmount, true)} / {formatIDR(fg.targetAmount, true)}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-3 gap-1.5 pt-2">
                <input
                  type="text"
                  value={fgName}
                  onChange={(e) => setFgName(e.target.value)}
                  placeholder="Nama target"
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 text-xs text-slate-900 dark:text-white"
                />
                <input
                  type="number"
                  value={fgCurrent}
                  onChange={(e) => setFgCurrent(e.target.value)}
                  placeholder="Terkumpul"
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
                />
                <div className="flex gap-1">
                  <input
                    type="number"
                    value={fgTarget}
                    onChange={(e) => setFgTarget(e.target.value)}
                    placeholder="Target Rp"
                    className="w-full min-w-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!fgName.trim() || Number(fgTarget) <= 0) return;
                      updateFinanceState((p) => ({
                        ...p,
                        financialGoals: [
                          ...p.financialGoals,
                          {
                            id: `fg-${Date.now()}`,
                            name: fgName.trim(),
                            currentAmount: Number(fgCurrent) || 0,
                            targetAmount: Number(fgTarget),
                            targetDate: '2028-12-31',
                          },
                        ],
                      }));
                      setFgName('');
                      setFgCurrent('');
                      setFgTarget('');
                    }}
                    className="p-1.5 rounded-lg bg-teal-600 text-white cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
