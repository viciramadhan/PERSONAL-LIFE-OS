import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  Edit3,
  EyeOff,
  FileSpreadsheet,
  GitBranch,
  Lock,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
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
import { DIVISION_META } from '../data/defaultData';
import { calculatePriorityGap, classifyPriorityGap } from '../engines/lifeBalanceEngine';
import { formatIDR } from '../engines/financialEngine';
import {
  exportLifeDataToJSON,
  exportSnapshotsAndTransactionsToCSV,
} from '../engines/snapshotEngine';
import {
  ConfirmDialog,
  EmptyStateCard,
  InfoTooltip,
  formatPeriodLabel,
} from '../components/UXHelpers';
import type {
  DivisionId,
  GoalLevel,
  KPIIndicator,
  LifeVision,
  PriorityLevel,
  StrategicGoal,
  VisionCategory,
} from '../types/lifeos';

const VISION_CATEGORIES: Array<{ value: VisionCategory; label: string }> = [
  { value: 'visi_utama', label: 'Visi Hidup 10 Tahun' },
  { value: 'finansial', label: 'Kondisi Keuangan' },
  { value: 'keluarga', label: 'Harapan Keluarga' },
  { value: 'kesehatan', label: 'Tujuan Kesehatan' },
  { value: 'karier', label: 'Karier & Kontribusi' },
  { value: 'pengembangan_diri', label: 'Pengembangan Diri' },
  { value: 'gaya_hidup', label: 'Gaya Hidup Diinginkan' },
  { value: 'nilai_pribadi', label: 'Nilai Pribadi' },
  { value: 'tidak_dikorbankan', label: 'Hal yang Tidak Dikorbankan' },
];

type ProgressSubTab = 'target' | 'visi' | 'keseimbangan' | 'indikator' | 'rekap';

interface ProgressViewProps {
  initialSubTab?: string;
}

export const ProgressView: React.FC<ProgressViewProps> = ({ initialSubTab }) => {
  const {
    state,
    kpiEvaluation,
    lifeBalance,
    alerts,
    updateDivisionWeights,
    upsertKpiIndicator,
    deleteKpiIndicator,
    upsertVision,
    deleteVision,
    upsertGoal,
    postponeGoal,
    deleteGoal,
    upsertBalanceAssessment,
    finalizeCurrentMonthSnapshot,
    correctSnapshot,
    setAlertStatus,
    showToast,
  } = useLifeOS();

  const resolveSubTab = (raw?: string): ProgressSubTab => {
    if (raw === 'visi' || raw === 'vision') return 'visi';
    if (raw === 'keseimbangan' || raw === 'balance') return 'keseimbangan';
    if (raw === 'indikator' || raw === 'kpi') return 'indikator';
    if (raw === 'rekap' || raw === 'warnings' || raw === 'history') return 'rekap';
    return 'target';
  };

  const [subTab, setSubTab] = useState<ProgressSubTab>(() => resolveSubTab(initialSubTab));

  useEffect(() => {
    if (initialSubTab) {
      setSubTab(resolveSubTab(initialSubTab));
    }
  }, [initialSubTab]);

  // --- Autosave Feedback ---
  const [autosaveNote, setAutosaveNote] = useState<string | null>(null);
  const flashAutosave = (msg = 'Tersimpan otomatis') => {
    setAutosaveNote(msg);
    window.setTimeout(() => setAutosaveNote(null), 1800);
  };

  // --- Confirmation Dialog ---
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    tone?: 'danger' | 'primary';
    onConfirm: () => void;
  } | null>(null);

  // --- TAB 1: TARGET UTAMA ---
  const [goalFormOpen, setGoalFormOpen] = useState(false);
  const [goalLevel, setGoalLevel] = useState<GoalLevel>('annual');
  const [goalDivision, setGoalDivision] = useState<DivisionId>('financial');
  const [goalVisionId, setGoalVisionId] = useState('');
  const [goalParentId, setGoalParentId] = useState('');
  const [goalTitle, setGoalTitle] = useState('');
  const [goalDesc, setGoalDesc] = useState('');
  const [goalBaseline, setGoalBaseline] = useState(0);
  const [goalTarget, setGoalTarget] = useState(100);
  const [goalActual, setGoalActual] = useState(0);
  const [goalUnit, setGoalUnit] = useState('%');
  const [goalPriority, setGoalPriority] = useState<PriorityLevel>('high');
  const [goalTargetDate, setGoalTargetDate] = useState('2026-12-31');
  const [goalFilterLevel, setGoalFilterLevel] = useState<'all' | GoalLevel>('all');
  const [goalSearch, setGoalSearch] = useState('');

  // --- TAB 2: VISI 10 TAHUN ---
  const [visFormOpen, setVisFormOpen] = useState(false);
  const [visCategory, setVisCategory] = useState<VisionCategory>('visi_utama');
  const [visTitle, setVisTitle] = useState('');
  const [visDesc, setVisDesc] = useState('');
  const [visYear, setVisYear] = useState(2036);
  const [visPriority, setVisPriority] = useState<PriorityLevel>('high');
  const [visProgress, setVisProgress] = useState(20);

  // --- TAB 4: INDIKATOR & BOBOT ---
  const [editingWeights, setEditingWeights] = useState(false);
  const [weightDraft, setWeightDraft] = useState<Record<DivisionId, number>>(() => {
    const map = {} as Record<DivisionId, number>;
    for (const d of state.divisions) map[d.id] = d.weight;
    return map;
  });
  const [expandedDiv, setExpandedDiv] = useState<DivisionId>('health');
  const [newIndName, setNewIndName] = useState('');
  const [newIndTarget, setNewIndTarget] = useState(10);
  const [newIndUnit, setNewIndUnit] = useState('sesi');
  const [newIndWeight, setNewIndWeight] = useState(20);
  const [newIndOver, setNewIndOver] = useState(false);

  // --- TAB 5: PERINGATAN & REKAP BULANAN ---
  const [snapNote, setSnapNote] = useState('');
  const [historyGranularity, setHistoryGranularity] = useState<'monthly' | 'quarterly' | 'annual'>(
    'monthly'
  );
  const [correctingPeriod, setCorrectingPeriod] = useState<string | null>(null);
  const [corrField, setCorrField] = useState<
    'overallKpiScore' | 'lifeBalanceScore' | 'totalIncome' | 'totalExpenses' | 'netWorth' | 'summaryNote'
  >('summaryNote');
  const [corrValue, setCorrValue] = useState('');
  const [corrReason, setCorrReason] = useState('');

  const activeAlertsCount = useMemo(
    () => alerts.filter((a) => a.status === 'active').length,
    [alerts]
  );

  const filteredGoals = useMemo(() => {
    return state.goals.filter((g) => {
      if (goalFilterLevel !== 'all' && g.level !== goalFilterLevel) return false;
      if (goalSearch.trim()) {
        const q = goalSearch.trim().toLowerCase();
        return (
          g.title.toLowerCase().includes(q) ||
          g.description.toLowerCase().includes(q) ||
          (DIVISION_META[g.divisionId]?.shortName || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [goalFilterLevel, goalSearch, state.goals]);

  const weightDraftTotal = useMemo(
    () =>
      Math.round(
        Object.values(weightDraft).reduce((acc, v) => acc + (Number(v) || 0), 0) * 100
      ) / 100,
    [weightDraft]
  );

  const radarData = useMemo(() => {
    return kpiEvaluation.divisions.map((div) => {
      const bal = lifeBalance.items.find((b) => b.divisionId === div.divisionId);
      return {
        aspek: div.shortName,
        skor: div.score ?? 0,
        kepuasan: bal ? bal.satisfaction * 20 : 0,
        jam: bal?.hoursPerWeek ?? 0,
      };
    });
  }, [kpiEvaluation.divisions, lifeBalance.items]);

  const historySeries = useMemo(() => {
    const sorted = [...state.snapshots].sort((a, b) => a.period.localeCompare(b.period));
    if (historyGranularity === 'monthly') {
      return sorted.map((s) => ({
        label: s.period,
        kondisi: s.overallKpiScore,
        keseimbangan: s.lifeBalanceScore,
        netWorthJt: Math.round(s.netWorth / 1_000_000),
      }));
    }
    const groups = new Map<string, { kpis: number[]; bals: number[]; netWorth: number }>();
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
      kondisi:
        g.kpis.length > 0
          ? Math.round((g.kpis.reduce((a, b) => a + b, 0) / g.kpis.length) * 10) / 10
          : null,
      keseimbangan:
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

  // --- Handlers ---
  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim()) {
      showToast('error', 'Tuliskan nama target terlebih dahulu.');
      return;
    }
    const newGoal: StrategicGoal = {
      id: `goal-${Date.now()}`,
      userId: state.profile.userId,
      level: goalLevel,
      visionId: goalVisionId || undefined,
      parentId: goalParentId || undefined,
      divisionId: goalDivision,
      title: goalTitle.trim(),
      description: goalDesc.trim(),
      startDate: `${state.activePeriod}-01`,
      targetDate: goalTargetDate,
      baseline: Number(goalBaseline) || 0,
      targetValue: Number(goalTarget) || 100,
      actualValue: Number(goalActual) || 0,
      unit: goalUnit.trim() || '%',
      priority: goalPriority,
      status: 'active',
      postponedCount: 0,
      evidence: '',
      dependencyIds: goalParentId ? [goalParentId] : [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    upsertGoal(newGoal);
    setGoalTitle('');
    setGoalDesc('');
    setGoalFormOpen(false);
  };

  const handleCreateVision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!visTitle.trim() || !visDesc.trim()) {
      showToast('error', 'Judul dan penjelasan visi wajib diisi.');
      return;
    }
    const newVision: LifeVision = {
      id: `vis-${Date.now()}`,
      userId: state.profile.userId,
      category: visCategory,
      title: visTitle.trim(),
      description: visDesc.trim(),
      targetYear: Number(visYear) || 2036,
      priority: visPriority,
      progress: Math.min(100, Math.max(0, Number(visProgress) || 0)),
      linkedGoalIds: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    upsertVision(newVision);
    setVisTitle('');
    setVisDesc('');
    setVisFormOpen(false);
  };

  const handleSaveDivisionWeights = () => {
    const res = updateDivisionWeights(weightDraft);
    if (!res.ok) {
      showToast('error', res.error || 'Total bobot harus tepat 100%.');
      return;
    }
    setEditingWeights(false);
  };

  const handleAddIndicator = (divisionId: DivisionId) => {
    if (!newIndName.trim() || newIndTarget <= 0) {
      showToast('error', 'Isi nama indikator dan angka target (> 0).');
      return;
    }
    const ind: KPIIndicator = {
      id: `kpi-${divisionId}-${Date.now()}`,
      userId: state.profile.userId,
      divisionId,
      name: newIndName.trim(),
      target: Number(newIndTarget),
      actual: null,
      unit: newIndUnit.trim() || 'unit',
      weight: Number(newIndWeight) || 0,
      allowOverachievement: newIndOver,
      period: state.activePeriod,
      evidence: '',
      notes: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    upsertKpiIndicator(ind);
    setNewIndName('');
    showToast('success', 'Indikator baru ditambahkan (berstatus Belum Diisi hingga Anda memasukkan hasil).');
  };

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
    showToast('success', `File ${filename} berhasil diunduh.`);
  };

  const handleRequestLockSnapshot = () => {
    setConfirmAction({
      title: `Kunci Rekap ${formatPeriodLabel(state.activePeriod)}?`,
      description:
        'Setelah dikunci, catatan rekap bulan ini disimpan permanen agar riwayat perkembangan Anda tidak berubah secara tidak sengaja. Jika perlu perbaikan nanti, tetap tersedia menu Koreksi Beraudit.',
      confirmLabel: 'Ya, Kunci Rekap Bulan Ini',
      tone: 'primary',
      onConfirm: () => {
        const res = finalizeCurrentMonthSnapshot(snapNote);
        if (!res.ok) {
          showToast('error', res.error || 'Gagal mengunci rekap bulanan.');
        } else {
          setSnapNote('');
        }
        setConfirmAction(null);
      },
    });
  };

  const handleCorrectionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!correctingPeriod) return;
    const val = corrField === 'summaryNote' ? corrValue : Number(corrValue);
    if (corrField !== 'summaryNote' && !Number.isFinite(val)) {
      showToast('error', 'Masukkan angka yang valid.');
      return;
    }
    const res = correctSnapshot(correctingPeriod, corrField, val, corrReason);
    if (!res.ok) {
      showToast('error', res.error || 'Koreksi gagal disimpan.');
      return;
    }
    setCorrectingPeriod(null);
    setCorrValue('');
    setCorrReason('');
  };

  return (
    <div className="space-y-6">
      {/* Header + Clean Sub-Navigation */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-teal-600 dark:text-teal-400">
              Perkembangan · {formatPeriodLabel(state.activePeriod)}
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Target, Keseimbangan & Kemajuan Hidup
            </h1>
          </div>
          {autosaveNote && (
            <span className="text-xs font-medium text-teal-600 dark:text-teal-400">
              {autosaveNote}
            </span>
          )}
        </div>

        {/* Scrollable horizontal segmented tabs — clean single-line */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 overflow-x-auto">
          {[
            { id: 'target', label: 'Target Utama' },
            { id: 'visi', label: 'Visi 10 Tahun' },
            { id: 'keseimbangan', label: 'Keseimbangan' },
            { id: 'indikator', label: 'Indikator & Bobot' },
            {
              id: 'rekap',
              label:
                activeAlertsCount > 0
                  ? `Peringatan & Rekap (${activeAlertsCount})`
                  : 'Peringatan & Rekap',
            },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as ProgressSubTab)}
              className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === t.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: TARGET UTAMA (STRATEGIC GOALS) */}
      {subTab === 'target' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                {[
                  { id: 'all', label: 'Semua' },
                  { id: 'annual', label: 'Tahunan' },
                  { id: 'quarterly', label: 'Kuartalan' },
                  { id: 'monthly', label: 'Bulanan' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setGoalFilterLevel(f.id as typeof goalFilterLevel)}
                    className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                      goalFilterLevel === f.id
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-500'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <div className="relative flex-1 sm:w-56">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={goalSearch}
                  onChange={(e) => setGoalSearch(e.target.value)}
                  placeholder="Cari target..."
                  className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-1.5 text-sm text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => setGoalFormOpen((v) => !v)}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {goalFormOpen ? 'Tutup Form' : 'Tambah Target'}
            </button>
          </div>

          {goalFormOpen && (
            <form
              onSubmit={handleCreateGoal}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 space-y-4"
            >
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Target Utama Baru
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Jangka Waktu</label>
                  <select
                    value={goalLevel}
                    onChange={(e) => setGoalLevel(e.target.value as GoalLevel)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="annual">Target Tahunan</option>
                    <option value="quarterly">Target Kuartalan (3 Bln)</option>
                    <option value="monthly">Target Bulanan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Aspek Kehidupan</label>
                  <select
                    value={goalDivision}
                    onChange={(e) => setGoalDivision(e.target.value as DivisionId)}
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
                  <label className="block text-xs text-slate-500 mb-1">Terhubung ke Visi (Opsional)</label>
                  <select
                    value={goalVisionId}
                    onChange={(e) => setGoalVisionId(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="">Tidak dihubungkan</option>
                    {state.visions.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Bagian dari Target (Opsional)</label>
                  <select
                    value={goalParentId}
                    onChange={(e) => setGoalParentId(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="">Berdiri sendiri</option>
                    {state.goals.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Nama Target</label>
                  <input
                    type="text"
                    value={goalTitle}
                    onChange={(e) => setGoalTitle(e.target.value)}
                    placeholder="Contoh: Mengumpulkan Dana Darurat 12 Bulan"
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Tanggal Target</label>
                  <input
                    type="date"
                    value={goalTargetDate}
                    onChange={(e) => setGoalTargetDate(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Nilai Awal</label>
                  <input
                    type="number"
                    value={goalBaseline}
                    onChange={(e) => setGoalBaseline(Number(e.target.value))}
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Angka Target</label>
                  <input
                    type="number"
                    value={goalTarget}
                    onChange={(e) => setGoalTarget(Number(e.target.value))}
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Saat Ini</label>
                  <input
                    type="number"
                    value={goalActual}
                    onChange={(e) => setGoalActual(Number(e.target.value))}
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Satuan</label>
                  <input
                    type="text"
                    value={goalUnit}
                    onChange={(e) => setGoalUnit(e.target.value)}
                    placeholder="%, juta, buku"
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Prioritas</label>
                  <select
                    value={goalPriority}
                    onChange={(e) => setGoalPriority(e.target.value as PriorityLevel)}
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="high">Tinggi</option>
                    <option value="medium">Menengah</option>
                    <option value="low">Rendah</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setGoalFormOpen(false)}
                  className="min-h-[44px] px-4 py-2 text-sm text-slate-500 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium cursor-pointer"
                >
                  Simpan Target
                </button>
              </div>
            </form>
          )}

          {filteredGoals.length === 0 ? (
            <EmptyStateCard
              title="Belum ada target utama di filter ini"
              description="Tetapkan target tahunan, kuartalan, atau bulanan yang jelas agar tindakan harian Anda memiliki arah."
              actionLabel="Buat Target Pertama"
              onAction={() => setGoalFormOpen(true)}
            />
          ) : (
            <div className="space-y-3">
              {filteredGoals.map((g) => {
                const denom = g.targetValue - g.baseline;
                const pct =
                  g.status === 'completed'
                    ? 100
                    : denom > 0
                      ? Math.min(100, Math.max(0, Math.round(((g.actualValue - g.baseline) / denom) * 100)))
                      : 0;
                const parentGoal = state.goals.find((p) => p.id === g.parentId);
                const linkedVision = state.visions.find((v) => v.id === g.visionId);

                return (
                  <div
                    key={g.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 space-y-4"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1">
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {g.level === 'annual'
                            ? 'Target Tahunan'
                            : g.level === 'quarterly'
                              ? 'Target Kuartalan'
                              : 'Target Bulanan'}{' '}
                          · {DIVISION_META[g.divisionId]?.shortName} · Batas {g.targetDate}
                          {g.postponedCount > 0 ? ` · Ditunda ${g.postponedCount}x` : ''}
                        </p>
                        <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                          {g.title}
                        </h3>
                        {(linkedVision || parentGoal) && (
                          <p className="inline-flex items-center gap-1.5 text-xs text-teal-600 dark:text-teal-400">
                            <GitBranch className="w-3.5 h-3.5" />
                            {parentGoal
                              ? `Bagian dari: ${parentGoal.title}`
                              : `Mendukung Visi: ${linkedVision?.title}`}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            upsertGoal({
                              ...g,
                              status: g.status === 'completed' ? 'active' : 'completed',
                              actualValue: g.status === 'completed' ? g.actualValue : g.targetValue,
                            })
                          }
                          aria-label="Tandai selesai"
                          title="Tandai selesai"
                          className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-slate-500 hover:text-emerald-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => postponeGoal(g.id)}
                          aria-label="Tunda target"
                          title="Tunda target"
                          className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-slate-500 hover:text-amber-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Clock className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmAction({
                              title: 'Hapus target utama?',
                              description: `Target "${g.title}" akan dihapus secara permanen.`,
                              confirmLabel: 'Ya, Hapus',
                              onConfirm: () => {
                                deleteGoal(g.id);
                                setConfirmAction(null);
                              },
                            })
                          }
                          aria-label="Hapus target"
                          title="Hapus target"
                          className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                      <div className="flex-1">
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="text-slate-500 dark:text-slate-400">
                            Status:{' '}
                            <strong className="text-slate-800 dark:text-slate-200">
                              {g.status === 'active'
                                ? 'Aktif'
                                : g.status === 'completed'
                                  ? 'Selesai'
                                  : g.status === 'postponed'
                                    ? 'Ditunda'
                                    : 'Dibatalkan'}
                            </strong>
                          </span>
                          <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                            {g.actualValue.toLocaleString('id-ID')} /{' '}
                            {g.targetValue.toLocaleString('id-ID')} {g.unit} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              g.status === 'completed'
                                ? 'bg-emerald-500'
                                : g.status === 'postponed'
                                  ? 'bg-amber-500'
                                  : 'bg-teal-600'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <label className="text-xs text-slate-500">Perbarui capaian:</label>
                        <input
                          type="number"
                          value={g.actualValue}
                          onChange={(e) => {
                            upsertGoal({ ...g, actualValue: Number(e.target.value) || 0 });
                            flashAutosave('Capaian diperbarui');
                          }}
                          className="w-28 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: VISI 10 TAHUN */}
      {subTab === 'visi' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Tuliskan gambaran hidup yang ingin Anda bangun dalam 10 tahun beserta nilai yang tidak boleh dikorbankan.
            </p>
            <button
              type="button"
              onClick={() => setVisFormOpen((v) => !v)}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              {visFormOpen ? 'Tutup Form' : 'Tambah Visi'}
            </button>
          </div>

          {visFormOpen && (
            <form
              onSubmit={handleCreateVision}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 space-y-4"
            >
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Visi 10 Tahun Baru
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Bidang Visi</label>
                  <select
                    value={visCategory}
                    onChange={(e) => setVisCategory(e.target.value as VisionCategory)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    {VISION_CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Tahun Target</label>
                  <input
                    type="number"
                    min={2026}
                    max={2060}
                    value={visYear}
                    onChange={(e) => setVisYear(Number(e.target.value))}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Prioritas</label>
                  <select
                    value={visPriority}
                    onChange={(e) => setVisPriority(e.target.value as PriorityLevel)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="high">Tinggi</option>
                    <option value="medium">Menengah</option>
                    <option value="low">Rendah</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">Judul Visi</label>
                <input
                  type="text"
                  value={visTitle}
                  onChange={(e) => setVisTitle(e.target.value)}
                  placeholder="Contoh: Keluarga harmonis dan keuangan mandiri pada usia 40"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">Penjelasan Singkat</label>
                <textarea
                  rows={3}
                  value={visDesc}
                  onChange={(e) => setVisDesc(e.target.value)}
                  placeholder="Ceritakan seperti apa keseharian yang ingin Anda jalani saat visi ini terwujud..."
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3 flex-1">
                  <span className="text-xs text-slate-500 whitespace-nowrap">
                    Progres saat ini: {visProgress}%
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={visProgress}
                    onChange={(e) => setVisProgress(Number(e.target.value))}
                    className="w-full accent-teal-600"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setVisFormOpen(false)}
                    className="min-h-[44px] px-4 py-2 text-sm text-slate-500 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="min-h-[44px] px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium cursor-pointer"
                  >
                    Simpan Visi
                  </button>
                </div>
              </div>
            </form>
          )}

          {state.visions.length === 0 ? (
            <EmptyStateCard
              title="Belum ada visi 10 tahun"
              description="Mulailah dengan menuliskan 1 atau 2 gambaran besar yang paling berarti bagi hidup Anda dalam 10 tahun ke depan."
              actionLabel="Tulis Visi Pertama"
              onAction={() => setVisFormOpen(true)}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {state.visions.map((v) => {
                const catLabel =
                  VISION_CATEGORIES.find((c) => c.value === v.category)?.label || v.category;
                const linkedGoals = state.goals.filter((g) => g.visionId === v.id);
                return (
                  <div
                    key={v.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                        <span>
                          {catLabel} · Target {v.targetYear}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmAction({
                              title: 'Hapus visi ini?',
                              description: `Visi "${v.title}" akan dihapus dari daftar visi Anda.`,
                              confirmLabel: 'Ya, Hapus',
                              onConfirm: () => {
                                deleteVision(v.id);
                                setConfirmAction(null);
                              },
                            })
                          }
                          aria-label={`Hapus visi ${v.title}`}
                          className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-white">
                        {v.title}
                      </h3>
                      <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {v.description}
                      </p>
                    </div>

                    <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500">
                          Kemajuan ({linkedGoals.length} target terhubung)
                        </span>
                        <span className="font-mono font-semibold text-teal-600 dark:text-teal-400">
                          {v.progress}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={v.progress}
                        onChange={(e) => {
                          upsertVision({ ...v, progress: Number(e.target.value) });
                          flashAutosave();
                        }}
                        className="w-full accent-teal-600 cursor-pointer"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: KESEIMBANGAN HIDUP (MOBILE-FRIENDLY CARDS, NO FORCED HORIZONTAL TABLE!) */}
      {subTab === 'keseimbangan' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Penilaian Keseimbangan Hidup
                </h2>
                <InfoTooltip
                  label="Cara Membaca Kesenjangan Prioritas"
                  explanation="Semakin penting suatu aspek tetapi kepuasannya rendah, semakin tinggi skor Kesenjangan Prioritasnya. Ini hanya panduan refleksi — Anda tidak harus membagi waktu sama rata di semua bidang."
                />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Geser nilai kepentingan (1–5), kepuasan (1–5), dan jam per minggu. Perubahan langsung tersimpan otomatis.
              </p>
            </div>
            <div className="text-left sm:text-right shrink-0">
              <p className="text-xs text-slate-500">Skor Keseimbangan</p>
              <p className="text-2xl font-bold font-mono tabular-nums text-teal-600 dark:text-teal-400">
                {lifeBalance.lifeBalanceScore !== null ? `${lifeBalance.lifeBalanceScore}%` : '—'}
              </p>
            </div>
          </div>

          {/* Responsive Cards (1 col mobile, 2 col desktop) — Zero horizontal scroll needed! */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                <div
                  key={div.id}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                        {div.name}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Kesenjangan:{' '}
                        <span className="font-mono font-semibold text-slate-900 dark:text-white">
                          {gap}
                        </span>{' '}
                        ·{' '}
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
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={168}
                        aria-label={`Jam per minggu untuk ${div.name}`}
                        value={hoursPerWeek}
                        onChange={(e) => {
                          upsertBalanceAssessment(div.id as DivisionId, {
                            importance,
                            satisfaction,
                            hoursPerWeek: Math.max(0, Number(e.target.value) || 0),
                            notes: existing?.notes || '',
                          });
                          flashAutosave();
                        }}
                        className="w-16 min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 text-xs font-mono text-right text-slate-900 dark:text-white"
                      />
                      <span className="text-xs text-slate-500">jam/mgg</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <div className="flex justify-between text-xs text-slate-500 mb-1">
                        <span>Seberapa penting</span>
                        <span className="font-mono font-semibold text-slate-900 dark:text-white">
                          {importance}/5
                        </span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={5}
                        value={importance}
                        onChange={(e) => {
                          upsertBalanceAssessment(div.id as DivisionId, {
                            importance: Number(e.target.value),
                            satisfaction,
                            hoursPerWeek,
                            notes: existing?.notes || '',
                          });
                          flashAutosave();
                        }}
                        className="w-full accent-teal-600 cursor-pointer"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-xs text-slate-500 mb-1">
                        <span>Kepuasan saat ini</span>
                        <span className="font-mono font-semibold text-sky-600 dark:text-sky-400">
                          {satisfaction}/5
                        </span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={5}
                        value={satisfaction}
                        onChange={(e) => {
                          upsertBalanceAssessment(div.id as DivisionId, {
                            importance,
                            satisfaction: Number(e.target.value),
                            hoursPerWeek,
                            notes: existing?.notes || '',
                          });
                          flashAutosave();
                        }}
                        className="w-full accent-sky-500 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 2 Clear Visuals with Human Explanations */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Peta Keseimbangan 7 Aspek Hidup
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 mb-3">
                Bentuk yang melebar merata menandakan skor kinerja dan kepuasan yang saling mendukung.
              </p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData} outerRadius="70%">
                    <PolarGrid stroke="#334155" strokeOpacity={0.3} />
                    <PolarAngleAxis dataKey="aspek" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                    <PolarRadiusAxis domain={[0, 100]} tick={{ fill: '#64748B', fontSize: 10 }} />
                    <Radar
                      name="Skor Aspek"
                      dataKey="skor"
                      stroke="#0D9488"
                      fill="#0D9488"
                      fillOpacity={0.22}
                      strokeWidth={2}
                    />
                    <Radar
                      name="Kepuasan (×20)"
                      dataKey="kepuasan"
                      stroke="#0284C7"
                      fill="#0284C7"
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
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Pembagian Waktu Mingguan ({lifeBalance.totalTrackedHours} jam/minggu)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 mb-3">
                Cek apakah waktu Anda sudah mengalir ke hal-hal yang paling penting bagi hidup Anda.
              </p>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={radarData} margin={{ top: 6, right: 10, left: -18, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.2} />
                    <XAxis dataKey="aspek" tick={{ fill: '#94A3B8', fontSize: 11 }} />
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
                    <Bar dataKey="jam" name="Jam / Minggu" fill="#0D9488" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: INDIKATOR & BOBOT (PLAIN-LANGUAGE KPI ENGINE) */}
      {subTab === 'indikator' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    Indikator 7 Aspek Kehidupan
                  </h2>
                  <InfoTooltip
                    label="Cara Kerja Indikator & Bobot"
                    explanation="Setiap aspek memiliki bobot prioritas (total 100%). Jika sebuah indikator belum diisi, statusnya 'Belum Diisi' dan tidak mengurangi skor Anda menjadi nol."
                  />
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Skor Kondisi Kehidupan:{' '}
                  <strong className="font-mono text-teal-600 dark:text-teal-400">
                    {kpiEvaluation.overallScore !== null
                      ? `${kpiEvaluation.overallScore}%`
                      : 'Belum dinilai'}
                  </strong>{' '}
                  · Kelengkapan Data:{' '}
                  <strong className="font-mono">{kpiEvaluation.dataCoveragePercent}%</strong> · Total
                  Bobot: <strong className="font-mono">{kpiEvaluation.divisionWeightValidation.total}%</strong>
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  const map = {} as Record<DivisionId, number>;
                  for (const d of state.divisions) map[d.id] = d.weight;
                  setWeightDraft(map);
                  setEditingWeights((v) => !v);
                }}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                <SlidersHorizontal className="w-4 h-4" />
                Atur Bobot 7 Aspek
              </button>
            </div>

            {editingWeights && (
              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <p className="text-xs text-slate-500">
                  Sesuaikan besar bobot setiap aspek sesuai fase hidup Anda saat ini. Jumlah seluruh bobot harus tepat 100%.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {state.divisions.map((d) => (
                    <div key={d.id} className="flex items-center justify-between gap-2 text-xs">
                      <label className="text-slate-700 dark:text-slate-300 truncate">
                        {d.shortName}
                      </label>
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={weightDraft[d.id] ?? d.weight}
                          onChange={(e) =>
                            setWeightDraft((prev) => ({
                              ...prev,
                              [d.id]: Number(e.target.value),
                            }))
                          }
                          className="w-16 min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 text-right font-mono text-slate-900 dark:text-white"
                        />
                        <span className="text-slate-400">%</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <p
                    className={`text-xs font-mono font-semibold ${
                      Math.abs(weightDraftTotal - 100) < 0.01
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    Total Bobot: {weightDraftTotal}%{' '}
                    {Math.abs(weightDraftTotal - 100) < 0.01 ? '(Siap disimpan)' : '(Harus tepat 100%)'}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingWeights(false)}
                      className="min-h-[40px] px-3 py-1.5 text-xs text-slate-500 cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      disabled={Math.abs(weightDraftTotal - 100) >= 0.01}
                      onClick={handleSaveDivisionWeights}
                      className="min-h-[40px] px-4 py-1.5 rounded-xl bg-teal-600 disabled:opacity-40 text-white text-xs font-medium cursor-pointer"
                    >
                      Simpan Bobot
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-3">
            {kpiEvaluation.divisions.map((div) => {
              const isOpen = expandedDiv === div.divisionId;
              const rawIndicators = state.kpis.filter(
                (k) => k.divisionId === div.divisionId && k.period === state.activePeriod
              );
              return (
                <div
                  key={div.divisionId}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedDiv(div.divisionId)}
                    className="w-full min-h-[64px] px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                  >
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                        {div.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Bobot {div.weight}% · {div.measuredCount}/{div.totalCount} indikator terisi
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                        {div.score !== null ? `${div.score}%` : 'Belum diisi'}
                      </span>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-5 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-4">
                      {!div.indicatorWeightValid && (
                        <p className="text-xs text-rose-600 dark:text-rose-400">
                          Total bobot indikator di aspek ini sekarang {div.indicatorWeightTotal}%. Sesuaikan agar jumlahnya 100%.
                        </p>
                      )}

                      <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                        {rawIndicators.map((ind) => {
                          const evalItem = div.indicators.find((e) => e.indicatorId === ind.id);
                          return (
                            <div
                              key={ind.id}
                              className="py-3.5 grid grid-cols-1 lg:grid-cols-12 gap-3 items-center"
                            >
                              <div className="lg:col-span-4">
                                <p className="text-sm font-medium text-slate-900 dark:text-white">
                                  {ind.name}
                                </p>
                                <p className="text-xs text-slate-500">Satuan: {ind.unit}</p>
                              </div>

                              <div className="grid grid-cols-3 lg:col-span-6 gap-2.5">
                                <div>
                                  <label className="block text-[11px] text-slate-400 mb-1">
                                    Target
                                  </label>
                                  <input
                                    type="number"
                                    min={0.1}
                                    step="any"
                                    value={ind.target}
                                    onChange={(e) => {
                                      upsertKpiIndicator({
                                        ...ind,
                                        target: Math.max(0.1, Number(e.target.value) || 0.1),
                                      });
                                      flashAutosave();
                                    }}
                                    className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] text-slate-400 mb-1">
                                    Hasil Saat Ini
                                  </label>
                                  <input
                                    type="number"
                                    step="any"
                                    placeholder="Belum diisi"
                                    value={ind.actual === null ? '' : ind.actual}
                                    onChange={(e) => {
                                      const raw = e.target.value;
                                      upsertKpiIndicator({
                                        ...ind,
                                        actual: raw === '' ? null : Math.max(0, Number(raw)),
                                      });
                                      flashAutosave();
                                    }}
                                    className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[11px] text-slate-400 mb-1">
                                    Bobot (%)
                                  </label>
                                  <input
                                    type="number"
                                    min={0}
                                    max={100}
                                    value={ind.weight}
                                    onChange={(e) => {
                                      upsertKpiIndicator({
                                        ...ind,
                                        weight: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                                      });
                                      flashAutosave();
                                    }}
                                    className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
                                  />
                                </div>
                              </div>

                              <div className="lg:col-span-2 flex items-center justify-between lg:justify-end gap-2">
                                <span
                                  className={`text-sm font-mono font-semibold tabular-nums ${
                                    evalItem?.score === null
                                      ? 'text-slate-400'
                                      : 'text-teal-600 dark:text-teal-400'
                                  }`}
                                >
                                  {evalItem?.score !== null && evalItem?.score !== undefined
                                    ? `${evalItem.score}%`
                                    : 'Belum diisi'}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmAction({
                                      title: 'Hapus indikator?',
                                      description: `Indikator "${ind.name}" akan dihapus dari periode ini.`,
                                      confirmLabel: 'Ya, Hapus',
                                      onConfirm: () => {
                                        deleteKpiIndicator(ind.id);
                                        setConfirmAction(null);
                                      },
                                    })
                                  }
                                  aria-label={`Hapus indikator ${ind.name}`}
                                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Quick Add Indicator */}
                      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-6 gap-2.5 items-end">
                        <div className="sm:col-span-2">
                          <label className="block text-xs text-slate-500 mb-1">
                            Tambah Indikator Baru
                          </label>
                          <input
                            type="text"
                            value={newIndName}
                            onChange={(e) => setNewIndName(e.target.value)}
                            placeholder="Contoh: Olahraga rutin"
                            className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-slate-500 mb-1">Target</label>
                          <input
                            type="number"
                            value={newIndTarget}
                            onChange={(e) => setNewIndTarget(Number(e.target.value))}
                            className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-slate-500 mb-1">Satuan</label>
                          <input
                            type="text"
                            value={newIndUnit}
                            onChange={(e) => setNewIndUnit(e.target.value)}
                            className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-xs text-slate-500 mb-1">Bobot %</label>
                          <input
                            type="number"
                            value={newIndWeight}
                            onChange={(e) => setNewIndWeight(Number(e.target.value))}
                            className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAddIndicator(div.divisionId)}
                          className="min-h-[42px] px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium cursor-pointer"
                        >
                          + Tambah
                        </button>
                      </div>
                      <label className="inline-flex items-center gap-2 text-xs text-slate-500 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newIndOver}
                          onChange={(e) => setNewIndOver(e.target.checked)}
                          className="accent-teal-600"
                        />
                        Izinkan hasil melampaui 100% untuk indikator baru
                      </label>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 5: PERINGATAN DINI & REKAP BULANAN TERKUNCI */}
      {subTab === 'rekap' && (
        <div className="space-y-6">
          {/* Peringatan Dini Section */}
          <section className="space-y-3">
            <div className="flex items-center gap-1.5">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Peringatan Dini ({activeAlertsCount} aktif)
              </h2>
              <InfoTooltip
                label="Peringatan Dini"
                explanation="Sinyal otomatis saat pola data menunjukkan potensi kelelahan, penurunan kesehatan, atau tekanan keuangan. Sifatnya sebagai pengingat ramah untuk bahan refleksi."
              />
            </div>

            {alerts.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-6 flex items-center gap-3">
                <ShieldCheck className="w-6 h-6 text-emerald-500 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    Tidak ada peringatan dini bulan ini
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Semua pola data yang tercatat masih berada dalam kondisi wajar.
                  </p>
                </div>
              </div>
            ) : (
              alerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`rounded-2xl border p-5 space-y-3 transition-opacity ${
                    alert.status === 'dismissed'
                      ? 'opacity-55 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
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
                          {alert.severity === 'high' ? 'Perlu Perhatian Segera' : 'Pengingat'}
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className="text-slate-500">
                          {alert.divisionId ? DIVISION_META[alert.divisionId]?.shortName : 'Umum'}
                        </span>
                      </div>
                      <h3 className="mt-1 text-base font-semibold text-slate-900 dark:text-white">
                        {alert.condition}
                      </h3>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {alert.status !== 'acknowledged' && (
                        <button
                          type="button"
                          onClick={() => setAlertStatus(alert.id, 'acknowledged')}
                          className="min-h-[40px] inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" /> Dipahami
                        </button>
                      )}
                      {alert.status !== 'dismissed' ? (
                        <button
                          type="button"
                          onClick={() => setAlertStatus(alert.id, 'dismissed')}
                          className="min-h-[40px] inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <EyeOff className="w-3.5 h-3.5" /> Tutup
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setAlertStatus(alert.id, 'active')}
                          className="min-h-[40px] inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs text-teal-600 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> Aktifkan
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div>
                      <p className="font-semibold text-slate-700 dark:text-slate-300">Data Pendukung</p>
                      <p className="text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                        {alert.supportingData}
                      </p>
                    </div>
                    <div>
                      <p className="font-semibold text-teal-700 dark:text-teal-400">
                        Saran Langkah Berikutnya
                      </p>
                      <p className="text-slate-700 dark:text-slate-200 mt-0.5 leading-relaxed">
                        {alert.recommendedNextAction}
                      </p>
                    </div>
                  </div>
                </div>
              ))
            )}
          </section>

          {/* Rekap Bulanan Terkunci & Ekspor */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    Simpan Rekap Bulanan ({formatPeriodLabel(state.activePeriod)})
                  </h2>
                  <InfoTooltip
                    label="Rekap Bulanan Terkunci"
                    explanation="Mengunci ringkasan skor dan keuangan di akhir bulan agar riwayat masa lalu tetap akurat dan tidak berubah oleh input bulan berikutnya."
                  />
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Simpan catatan akhir bulan sebagai arsip permanen. Anda juga dapat mengunduh seluruh data kapan saja.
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
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" /> CSV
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
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> JSON
                </button>
              </div>
            </div>

            {currentPeriodLocked ? (
              <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400">
                <Lock className="w-4 h-4 shrink-0" />
                Rekap {formatPeriodLabel(state.activePeriod)} sudah tersimpan permanen.
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={snapNote}
                  onChange={(e) => setSnapNote(e.target.value)}
                  placeholder="Catatan singkat penutup bulan ini (opsional)..."
                  className="flex-1 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={handleRequestLockSnapshot}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium whitespace-nowrap cursor-pointer"
                >
                  <Lock className="w-4 h-4" /> Kunci Rekap Bulan Ini
                </button>
              </div>
            )}
          </section>

          {/* Historical Trend Chart */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Tren Rekap dari Waktu ke Waktu
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Perbandingan Skor Kondisi Kehidupan, Keseimbangan, dan Kekayaan Bersih (juta Rp).
                </p>
              </div>
              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                {[
                  { id: 'monthly', label: 'Bulanan' },
                  { id: 'quarterly', label: 'Kuartalan' },
                  { id: 'annual', label: 'Tahunan' },
                ].map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setHistoryGranularity(g.id as typeof historyGranularity)}
                    className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${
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
              <EmptyStateCard
                title="Belum ada arsip rekap bulanan"
                description="Kunci rekap bulanan pertama Anda di atas untuk mulai membangun riwayat perkembangan jangka panjang."
              />
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={historySeries} margin={{ top: 5, right: 12, left: -14, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.2} />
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
                      dataKey="kondisi"
                      name="Kondisi Hidup (%)"
                      stroke="#0D9488"
                      strokeWidth={2}
                      connectNulls
                    />
                    <Line
                      yAxisId="left"
                      type="monotone"
                      dataKey="keseimbangan"
                      name="Keseimbangan (%)"
                      stroke="#0284C7"
                      strokeWidth={2}
                      connectNulls
                    />
                    <Line
                      yAxisId="right"
                      type="monotone"
                      dataKey="netWorthJt"
                      name="Aset Bersih (Juta Rp)"
                      stroke="#D97706"
                      strokeWidth={2}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>

          {/* Arsip Rekap Bulanan (Card List — Mobile Friendly!) */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Arsip Rekap Bulanan ({state.snapshots.length})
            </h3>
            {state.snapshots.length === 0 ? (
              <p className="text-xs text-slate-500">Belum ada rekap yang dikunci.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {[...state.snapshots].reverse().map((s) => (
                  <div
                    key={s.period}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {formatPeriodLabel(s.period)}
                        {s.correctionCount > 0 && (
                          <span className="ml-2 text-xs font-normal text-amber-600 dark:text-amber-400">
                            · Dikoreksi {s.correctionCount}x
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                        Kondisi {s.overallKpiScore !== null ? `${s.overallKpiScore}%` : '—'} ·
                        Keseimbangan {s.lifeBalanceScore !== null ? `${s.lifeBalanceScore}%` : '—'} ·
                        Aset Bersih {formatIDR(s.netWorth, true)} · Data {s.dataCoveragePercent}%
                      </p>
                      {s.summaryNote && (
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                          "{s.summaryNote}"
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setCorrectingPeriod(s.period);
                        setCorrField('summaryNote');
                        setCorrValue(s.summaryNote || '');
                        setCorrReason('');
                      }}
                      className="self-start sm:self-center min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-teal-600 dark:text-teal-400 cursor-pointer shrink-0"
                    >
                      <Edit3 className="w-3.5 h-3.5" /> Koreksi Beraudit
                    </button>
                  </div>
                ))}
              </div>
            )}

            {correctingPeriod && (
              <form
                onSubmit={handleCorrectionSubmit}
                className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3"
              >
                <p className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                  Koreksi Rekap {formatPeriodLabel(correctingPeriod)} (Tercatat di Riwayat Audit)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <select
                    value={corrField}
                    onChange={(e) => setCorrField(e.target.value as typeof corrField)}
                    className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="summaryNote">Catatan Ringkasan</option>
                    <option value="netWorth">Kekayaan Bersih (Rp)</option>
                    <option value="totalIncome">Total Pemasukan (Rp)</option>
                    <option value="totalExpenses">Total Pengeluaran (Rp)</option>
                    <option value="overallKpiScore">Skor Kondisi Kehidupan (%)</option>
                    <option value="lifeBalanceScore">Skor Keseimbangan (%)</option>
                  </select>
                  <input
                    type={corrField === 'summaryNote' ? 'text' : 'number'}
                    step="any"
                    value={corrValue}
                    onChange={(e) => setCorrValue(e.target.value)}
                    placeholder="Nilai baru..."
                    className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                  />
                  <input
                    type="text"
                    value={corrReason}
                    onChange={(e) => setCorrReason(e.target.value)}
                    placeholder="Alasan koreksi (min. 5 huruf)..."
                    className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setCorrectingPeriod(null)}
                    className="min-h-[40px] px-3 py-1.5 text-xs text-slate-500 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="min-h-[40px] px-4 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-medium cursor-pointer"
                  >
                    Simpan Koreksi
                  </button>
                </div>
              </form>
            )}
          </section>

          {state.auditRecords.length > 0 && (
            <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white mb-3">
                Catatan Perubahan Rekap ({state.auditRecords.length})
              </h3>
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                {state.auditRecords.map((rec) => (
                  <div key={rec.id} className="py-2.5 space-y-0.5">
                    <p className="font-medium text-slate-900 dark:text-white">
                      {formatPeriodLabel(rec.snapshotId)} · {rec.fieldPath}:{' '}
                      <span className="text-slate-500">{rec.oldValue}</span> →{' '}
                      <span className="text-teal-600 dark:text-teal-400">{rec.newValue}</span>
                    </p>
                    <p className="text-slate-500">
                      Alasan: {rec.reason} · {new Date(rec.createdAt).toLocaleString('id-ID')}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={confirmAction?.title || ''}
        description={confirmAction?.description || ''}
        confirmLabel={confirmAction?.confirmLabel || 'Lanjutkan'}
        tone={confirmAction?.tone || 'danger'}
        onConfirm={() => confirmAction?.onConfirm()}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
};
