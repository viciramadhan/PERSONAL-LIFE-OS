import React, { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Circle,
  Plus,
  Search,
  Star,
  Trash2,
  Zap,
} from 'lucide-react';
import { useLifeOS } from '../context/LifeOSContext';
import { DIVISION_META, QUICK_LOG_TEMPLATES } from '../data/defaultData';
import {
  ConfirmDialog,
  EmptyStateCard,
  InfoTooltip,
  formatPeriodLabel,
  getTodayInPeriod,
} from '../components/UXHelpers';
import type { ActionHorizon, ActionPlan, DivisionId } from '../types/lifeos';

interface DailyLogViewProps {
  initialSubTab?: string;
  onOpenQuickInput: () => void;
}

export const DailyLogView: React.FC<DailyLogViewProps> = ({
  initialSubTab,
  onOpenQuickInput,
}) => {
  const {
    state,
    addDailyLog,
    deleteDailyLog,
    upsertAction,
    deleteAction,
    showToast,
  } = useLifeOS();

  const [subTab, setSubTab] = useState<'catatan' | 'tindakan'>(
    initialSubTab === 'tindakan' || initialSubTab === 'actions' ? 'tindakan' : 'catatan'
  );

  useEffect(() => {
    if (initialSubTab === 'tindakan' || initialSubTab === 'actions') {
      setSubTab('tindakan');
    } else if (initialSubTab === 'catatan' || initialSubTab === 'log') {
      setSubTab('catatan');
    }
  }, [initialSubTab]);

  // --- Daily Log Search, Filter & Detailed Form ---
  const [logSearch, setLogSearch] = useState('');
  const [logDivFilter, setLogDivFilter] = useState<'all' | DivisionId>('all');
  const [logScope, setLogScope] = useState<'daily' | 'weekly' | 'monthly'>('monthly');
  const [detailFormOpen, setDetailFormOpen] = useState(false);

  const [logDate, setLogDate] = useState(() => getTodayInPeriod(state.activePeriod));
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

  // --- Action Planner State ---
  const [actionFormOpen, setActionFormOpen] = useState(false);
  const [actionTitle, setActionTitle] = useState('');
  const [actionHorizon, setActionHorizon] = useState<ActionHorizon>('weekly');
  const [actionDivision, setActionDivision] = useState<DivisionId>('health');
  const [actionGoalId, setActionGoalId] = useState('');
  const [actionKpiId, setActionKpiId] = useState('');
  const [actionDeadline, setActionDeadline] = useState(() => getTodayInPeriod(state.activePeriod));
  const [actionTopPrio, setActionTopPrio] = useState(false);
  const [actionFilter, setActionFilter] = useState<'all' | ActionHorizon>('all');
  const [actionSearch, setActionSearch] = useState('');

  // --- Confirmation Dialog State ---
  const [pendingDelete, setPendingDelete] = useState<{
    kind: 'log' | 'action';
    id: string;
    label: string;
  } | null>(null);

  useEffect(() => {
    setLogDate(getTodayInPeriod(state.activePeriod));
  }, [state.activePeriod]);

  const filteredLogs = useMemo(() => {
    let base = state.dailyLogs;
    if (logScope === 'daily') {
      base = base.filter((l) => l.date === logDate);
    } else if (logScope === 'weekly') {
      base = base.slice(0, 14);
    } else {
      base = base.filter((l) => l.date.startsWith(state.activePeriod));
    }
    if (logDivFilter !== 'all') {
      base = base.filter((l) => l.divisionId === logDivFilter);
    }
    if (logSearch.trim()) {
      const q = logSearch.trim().toLowerCase();
      base = base.filter(
        (l) =>
          l.title.toLowerCase().includes(q) ||
          l.category.toLowerCase().includes(q) ||
          l.notes.toLowerCase().includes(q)
      );
    }
    return base;
  }, [logDate, logDivFilter, logScope, logSearch, state.activePeriod, state.dailyLogs]);

  const avgMood = useMemo(() => {
    if (filteredLogs.length === 0) return null;
    return Math.round((filteredLogs.reduce((a, l) => a + l.mood, 0) / filteredLogs.length) * 10) / 10;
  }, [filteredLogs]);

  const avgSat = useMemo(() => {
    if (filteredLogs.length === 0) return null;
    return (
      Math.round((filteredLogs.reduce((a, l) => a + l.satisfaction, 0) / filteredLogs.length) * 10) /
      10
    );
  }, [filteredLogs]);

  const activeTopPriorityCount = useMemo(
    () => state.actions.filter((a) => a.isTopPriority && a.status !== 'done').length,
    [state.actions]
  );

  const filteredActions = useMemo(() => {
    let list = state.actions;
    if (actionFilter !== 'all') {
      list = list.filter((a) => a.horizon === actionFilter);
    }
    if (actionSearch.trim()) {
      const q = actionSearch.trim().toLowerCase();
      list = list.filter(
        (a) => a.title.toLowerCase().includes(q) || a.notes.toLowerCase().includes(q)
      );
    }
    return list;
  }, [actionFilter, actionSearch, state.actions]);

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

  const handleTemplateTap = (tpl: (typeof QUICK_LOG_TEMPLATES)[number]) => {
    addDailyLog({
      date: getTodayInPeriod(state.activePeriod),
      time: new Date().toTimeString().slice(0, 5),
      divisionId: tpl.divisionId,
      category: tpl.category,
      title: tpl.title,
      numericValue: tpl.numericValue,
      unit: tpl.unit,
      mood: tpl.mood,
      satisfaction: tpl.satisfaction,
      notes: '',
    });
  };

  const handleDetailedLogSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!logTitle.trim()) {
      showToast('error', 'Tuliskan dulu nama aktivitas yang ingin dicatat.');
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
    setDetailFormOpen(false);
  };

  const handleCreateAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionTitle.trim()) {
      showToast('error', 'Tuliskan rencana tindakan terlebih dahulu.');
      return;
    }
    const res = upsertAction({
      id: `act-${Date.now()}`,
      userId: state.profile.userId,
      title: actionTitle.trim(),
      horizon: actionHorizon,
      divisionId: actionDivision,
      goalId: actionGoalId || undefined,
      kpiId: actionKpiId || undefined,
      deadline: actionDeadline,
      isTopPriority: actionTopPrio,
      status: 'todo',
      notes: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    if (!res.ok) {
      showToast('error', res.error || 'Gagal menambahkan tindakan.');
      return;
    }
    setActionTitle('');
    setActionTopPrio(false);
    setActionFormOpen(false);
    showToast('success', 'Tindakan baru ditambahkan ke daftar.');
  };

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;
    if (pendingDelete.kind === 'log') {
      deleteDailyLog(pendingDelete.id);
      showToast('info', 'Catatan aktivitas dihapus.');
    } else {
      deleteAction(pendingDelete.id);
      showToast('info', 'Tindakan dihapus dari daftar.');
    }
    setPendingDelete(null);
  };

  return (
    <div className="space-y-6">
      {/* Header & Sub-tab Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-teal-600 dark:text-teal-400">
            Aktivitas · {formatPeriodLabel(state.activePeriod)}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Catatan Harian & Daftar Tindakan
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Catat kegiatan penting dalam hitungan detik dan jaga fokus pada maksimal 3 prioritas utama.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setSubTab('catatan')}
            className={`flex-1 sm:flex-none min-h-[42px] px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'catatan'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Catatan Harian
          </button>
          <button
            type="button"
            onClick={() => setSubTab('tindakan')}
            className={`flex-1 sm:flex-none min-h-[42px] px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
              subTab === 'tindakan'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Daftar Tindakan ({state.actions.filter((a) => a.status !== 'done').length})
          </button>
        </div>
      </div>

      {/* TAB 1: CATATAN HARIAN */}
      {subTab === 'catatan' && (
        <div className="space-y-5">
          {/* 1-Tap Quick Templates + Action Buttons */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Catat Cepat dalam 1 Ketukan
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onOpenQuickInput}
                  className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs sm:text-sm font-medium cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Catat Aktivitas
                </button>
                <button
                  type="button"
                  onClick={() => setDetailFormOpen((v) => !v)}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {detailFormOpen ? 'Tutup Form Lengkap' : 'Form Lengkap + Foto'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {QUICK_LOG_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleTemplateTap(tpl)}
                  className="min-h-[56px] text-left rounded-xl border border-slate-200 dark:border-slate-800 hover:border-teal-500 bg-slate-50/70 dark:bg-slate-950/60 p-3 transition-colors cursor-pointer"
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

          {/* Optional Detailed Form (collapsed by default so users aren't overwhelmed) */}
          {detailFormOpen && (
            <form
              onSubmit={handleDetailedLogSubmit}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 space-y-4"
            >
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Catatan Aktivitas Lengkap (Opsional)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Gunakan jika ingin melampirkan angka capaian spesifik, jam, atau foto bukti.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Tanggal</label>
                  <input
                    type="date"
                    value={logDate}
                    onChange={(e) => setLogDate(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Waktu</label>
                  <input
                    type="time"
                    value={logTime}
                    onChange={(e) => setLogTime(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Aspek Kehidupan</label>
                  <select
                    value={logDivision}
                    onChange={(e) => setLogDivision(e.target.value as DivisionId)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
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
                    placeholder="Contoh: Olahraga, Belajar"
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-1">
                  <label className="block text-xs text-slate-500 mb-1">Apa yang dilakukan?</label>
                  <input
                    type="text"
                    value={logTitle}
                    onChange={(e) => setLogTitle(e.target.value)}
                    placeholder="Contoh: Lari pagi 5 km"
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Capaian Angka (Opsional)</label>
                  <input
                    type="number"
                    step="any"
                    value={logNum}
                    onChange={(e) => setLogNum(e.target.value)}
                    placeholder="Contoh: 30"
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Satuan</label>
                  <input
                    type="text"
                    value={logUnit}
                    onChange={(e) => setLogUnit(e.target.value)}
                    placeholder="menit, jam, halaman"
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex justify-between text-xs text-slate-500 mb-1">
                    <span>Suasana Hati</span>
                    <span className="font-mono font-semibold text-slate-900 dark:text-white">
                      {logMood}/5
                    </span>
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
                    <span className="font-mono font-semibold text-slate-900 dark:text-white">
                      {logSat}/5
                    </span>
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
                <input
                  type="text"
                  value={logNotes}
                  onChange={(e) => setLogNotes(e.target.value)}
                  placeholder="Contoh: Merasa lebih fokus setelah olahraga pagi"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-teal-500 cursor-pointer">
                  <Camera className="w-4 h-4 text-teal-600" />
                  <span>{logPhoto ? 'Foto Bukti Terpasang' : 'Lampirkan Foto (Opsional)'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDetailFormOpen(false)}
                    className="min-h-[44px] px-4 py-2 rounded-xl text-sm text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="min-h-[44px] px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium cursor-pointer"
                  >
                    Simpan Catatan
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Summary, Search, Filter & Activity List */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="grid grid-cols-3 gap-4 sm:gap-8">
                <div>
                  <p className="text-xs text-slate-500">Total Catatan</p>
                  <p className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                    {filteredLogs.length}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Rata-rata Mood</p>
                  <p className="text-xl font-bold font-mono tabular-nums text-teal-600 dark:text-teal-400">
                    {avgMood !== null ? `${avgMood}/5` : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Kepuasan</p>
                  <p className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                    {avgSat !== null ? `${avgSat}/5` : '—'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 w-fit">
                {[
                  { id: 'daily', label: 'Hari Ini' },
                  { id: 'weekly', label: 'Terbaru' },
                  { id: 'monthly', label: 'Bulan Ini' },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setLogScope(s.id as typeof logScope)}
                    className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                      logScope === s.id
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Search & Division Filter */}
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  placeholder="Cari aktivitas atau catatan..."
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-10 pr-3 py-2 text-sm text-slate-900 dark:text-white focus:border-teal-500 focus:outline-none"
                />
              </div>
              <select
                aria-label="Filter berdasarkan aspek hidup"
                value={logDivFilter}
                onChange={(e) => setLogDivFilter(e.target.value as 'all' | DivisionId)}
                className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
              >
                <option value="all">Semua Aspek Hidup</option>
                {state.divisions.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.shortName}
                  </option>
                ))}
              </select>
            </div>

            {filteredLogs.length === 0 ? (
              <EmptyStateCard
                title="Belum ada catatan aktivitas di filter ini"
                description="Gunakan tombol + Catat Aktivitas atau ketuk salah satu template cepat di atas untuk mencatat kegiatan Anda kurang dari 30 detik."
                actionLabel="Catat Aktivitas Sekarang"
                onAction={onOpenQuickInput}
              />
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredLogs.map((log) => (
                  <div
                    key={log.id}
                    className="py-3.5 flex items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      {log.photoThumbnail && (
                        <img
                          src={log.photoThumbnail}
                          alt={log.title}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          {log.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {log.date} · {log.time} · {DIVISION_META[log.divisionId]?.shortName} ·{' '}
                          {log.category}
                          {log.numericValue !== null && log.numericValue !== undefined
                            ? ` · ${log.numericValue} ${log.unit || ''}`
                            : ''}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                          Kondisi {log.mood}/5 · Kepuasan {log.satisfaction}/5
                          {log.notes ? ` — ${log.notes}` : ''}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setPendingDelete({ kind: 'log', id: log.id, label: log.title })
                      }
                      aria-label={`Hapus catatan ${log.title}`}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: DAFTAR TINDAKAN (ACTION PLANNER) */}
      {subTab === 'tindakan' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Prioritas Utama Aktif: {activeTopPriorityCount} dari 3
                </h2>
                <InfoTooltip
                  label="Batas 3 Prioritas Utama"
                  explanation="Kami membatasi maksimal 3 prioritas utama aktif secara bersamaan agar Anda tetap fokus, tenang, dan tidak kewalahan."
                />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Ketuk lingkaran untuk menandai selesai, atau ketuk bintang untuk memilih prioritas utama.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActionFormOpen((v) => !v)}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {actionFormOpen ? 'Tutup Form' : 'Tambah Tindakan'}
            </button>
          </div>

          {actionFormOpen && (
            <form
              onSubmit={handleCreateAction}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 space-y-4"
            >
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Rencana Tindakan Baru
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="md:col-span-2">
                  <label className="block text-xs text-slate-500 mb-1">Apa yang ingin diselesaikan?</label>
                  <input
                    type="text"
                    value={actionTitle}
                    onChange={(e) => setActionTitle(e.target.value)}
                    placeholder="Contoh: Jadwalkan pemeriksaan kesehatan tahunan"
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Tenggat Waktu</label>
                  <input
                    type="date"
                    value={actionDeadline}
                    onChange={(e) => setActionDeadline(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Rentang Waktu</label>
                  <select
                    value={actionHorizon}
                    onChange={(e) => setActionHorizon(e.target.value as ActionHorizon)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="daily">Tugas Harian</option>
                    <option value="weekly">Prioritas Mingguan</option>
                    <option value="monthly">Rencana Bulanan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Aspek Kehidupan</label>
                  <select
                    value={actionDivision}
                    onChange={(e) => setActionDivision(e.target.value as DivisionId)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    {state.divisions.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.shortName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Hubungkan ke Target (Opsional)</label>
                  <select
                    value={actionGoalId}
                    onChange={(e) => setActionGoalId(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="">Tidak dihubungkan</option>
                    {state.goals.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Hubungkan ke Indikator (Opsional)</label>
                  <select
                    value={actionKpiId}
                    onChange={(e) => setActionKpiId(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="">Tidak dihubungkan</option>
                    {state.kpis
                      .filter((k) => k.period === state.activePeriod)
                      .map((k) => (
                        <option key={k.id} value={k.id}>
                          {k.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="inline-flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={actionTopPrio}
                    onChange={(e) => setActionTopPrio(e.target.checked)}
                    className="w-4 h-4 rounded accent-teal-600"
                  />
                  Jadikan Prioritas Utama (maks. 3 aktif)
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActionFormOpen(false)}
                    className="min-h-[44px] px-4 py-2 rounded-xl text-sm text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="min-h-[44px] px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium cursor-pointer"
                  >
                    Simpan Tindakan
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Filter & Search Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 overflow-x-auto">
              {[
                { id: 'all', label: 'Semua' },
                { id: 'daily', label: 'Harian' },
                { id: 'weekly', label: 'Mingguan' },
                { id: 'monthly', label: 'Bulanan' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setActionFilter(f.id as typeof actionFilter)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                    actionFilter === f.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="relative sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={actionSearch}
                onChange={(e) => setActionSearch(e.target.value)}
                placeholder="Cari tindakan..."
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-10 pr-3 py-2 text-sm text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {filteredActions.length === 0 ? (
            <EmptyStateCard
              title="Belum ada daftar tindakan"
              description="Tambahkan langkah sederhana yang bisa Anda selesaikan hari ini atau minggu ini agar target besar terasa nyata."
              actionLabel="Tambah Tindakan Pertama"
              onAction={() => setActionFormOpen(true)}
            />
          ) : (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 divide-y divide-slate-100 dark:divide-slate-800/80">
              {filteredActions.map((act: ActionPlan) => {
                const nextStatus = act.status === 'done' ? 'todo' : 'done';
                return (
                  <div
                    key={act.id}
                    className="p-4 flex items-start sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => {
                          const res = upsertAction({ ...act, status: nextStatus });
                          if (!res.ok) {
                            showToast('error', res.error || 'Batas prioritas tercapai.');
                          } else {
                            showToast(
                              'success',
                              nextStatus === 'done'
                                ? 'Tindakan ditandai selesai.'
                                : 'Tindakan dibuka kembali.'
                            );
                          }
                        }}
                        aria-label={`Ubah status ${act.title}`}
                        className="min-h-[44px] min-w-[44px] -m-2 flex items-center justify-center cursor-pointer shrink-0"
                      >
                        {act.status === 'done' ? (
                          <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                        ) : (
                          <Circle className="w-5 h-5 text-slate-400 hover:text-teal-500" />
                        )}
                      </button>
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-medium ${
                            act.status === 'done'
                              ? 'line-through text-slate-400'
                              : 'text-slate-900 dark:text-white'
                          }`}
                        >
                          {act.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {DIVISION_META[act.divisionId]?.shortName} ·{' '}
                          {act.horizon === 'daily'
                            ? 'Harian'
                            : act.horizon === 'weekly'
                              ? 'Mingguan'
                              : 'Bulanan'}{' '}
                          · Tenggat {act.deadline}
                          {act.isTopPriority ? ' · Prioritas Utama' : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const res = upsertAction({ ...act, isTopPriority: !act.isTopPriority });
                          if (!res.ok) {
                            showToast('error', res.error || 'Maksimal 3 prioritas utama.');
                          }
                        }}
                        aria-label="Tandai prioritas utama"
                        className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl cursor-pointer ${
                          act.isTopPriority
                            ? 'text-amber-500 bg-amber-500/10'
                            : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <Star className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPendingDelete({ kind: 'action', id: act.id, label: act.title })
                        }
                        aria-label={`Hapus tindakan ${act.title}`}
                        className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title={pendingDelete?.kind === 'log' ? 'Hapus catatan aktivitas?' : 'Hapus tindakan ini?'}
        description={`"${pendingDelete?.label || ''}" akan dihapus dari catatan Anda. Tindakan ini tidak bisa dibatalkan.`}
        confirmLabel="Ya, Hapus"
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
};
