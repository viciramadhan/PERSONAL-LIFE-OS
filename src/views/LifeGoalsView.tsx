import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  GitBranch,
  Plus,
  SlidersHorizontal,
  Star,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useLifeOS } from '../context/LifeOSContext';
import { DIVISION_META } from '../data/defaultData';
import type {
  ActionHorizon,
  ActionPlan,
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
  { value: 'finansial', label: 'Kondisi Finansial' },
  { value: 'keluarga', label: 'Aspirasi Keluarga' },
  { value: 'kesehatan', label: 'Tujuan Kesehatan' },
  { value: 'karier', label: 'Ambisi Karier & Kontribusi' },
  { value: 'pengembangan_diri', label: 'Pengembangan Diri' },
  { value: 'gaya_hidup', label: 'Gaya Hidup Diinginkan' },
  { value: 'nilai_pribadi', label: 'Nilai Pribadi' },
  { value: 'tidak_dikorbankan', label: 'Hal yang Tidak Dikorbankan' },
];

interface LifeGoalsViewProps {
  initialSubTab?: string;
}

export const LifeGoalsView: React.FC<LifeGoalsViewProps> = ({ initialSubTab }) => {
  const {
    state,
    kpiEvaluation,
    updateDivisionWeights,
    upsertKpiIndicator,
    deleteKpiIndicator,
    upsertVision,
    deleteVision,
    upsertGoal,
    postponeGoal,
    deleteGoal,
    upsertAction,
    deleteAction,
    showToast,
  } = useLifeOS();

  const [subTab, setSubTab] = useState<'vision' | 'goals' | 'actions' | 'kpi'>(
    (initialSubTab as 'vision' | 'goals' | 'actions' | 'kpi') || 'vision'
  );

  useEffect(() => {
    if (
      initialSubTab === 'vision' ||
      initialSubTab === 'goals' ||
      initialSubTab === 'actions' ||
      initialSubTab === 'kpi'
    ) {
      setSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  // --- Vision Form State ---
  const [visFormOpen, setVisFormOpen] = useState(false);
  const [visCategory, setVisCategory] = useState<VisionCategory>('visi_utama');
  const [visTitle, setVisTitle] = useState('');
  const [visDesc, setVisDesc] = useState('');
  const [visYear, setVisYear] = useState(2036);
  const [visPriority, setVisPriority] = useState<PriorityLevel>('high');
  const [visProgress, setVisProgress] = useState(20);

  // --- Goal Form State ---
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

  // --- Action Form State ---
  const [actionTitle, setActionTitle] = useState('');
  const [actionHorizon, setActionHorizon] = useState<ActionHorizon>('weekly');
  const [actionDivision, setActionDivision] = useState<DivisionId>('health');
  const [actionGoalId, setActionGoalId] = useState('');
  const [actionKpiId, setActionKpiId] = useState('');
  const [actionDeadline, setActionDeadline] = useState('2026-12-15');
  const [actionTopPrio, setActionTopPrio] = useState(false);
  const [actionFilter, setActionFilter] = useState<'all' | ActionHorizon>('all');

  // --- KPI Weight Editor State ---
  const [editingWeights, setEditingWeights] = useState(false);
  const [weightDraft, setWeightDraft] = useState<Record<DivisionId, number>>(() => {
    const map = {} as Record<DivisionId, number>;
    for (const d of state.divisions) map[d.id] = d.weight;
    return map;
  });
  const [expandedDiv, setExpandedDiv] = useState<DivisionId>('financial');
  const [newIndName, setNewIndName] = useState('');
  const [newIndTarget, setNewIndTarget] = useState(10);
  const [newIndUnit, setNewIndUnit] = useState('sesi');
  const [newIndWeight, setNewIndWeight] = useState(20);
  const [newIndOver, setNewIndOver] = useState(false);

  const weightDraftTotal = useMemo(
    () =>
      Math.round(
        Object.values(weightDraft).reduce((acc, v) => acc + (Number(v) || 0), 0) * 100
      ) / 100,
    [weightDraft]
  );

  const activeTopPriorityCount = useMemo(
    () => state.actions.filter((a) => a.isTopPriority && a.status !== 'done').length,
    [state.actions]
  );

  const handleCreateVision = (e: React.FormEvent) => {
    e.preventDefault();
    if (!visTitle.trim() || !visDesc.trim()) {
      showToast('error', 'Judul dan deskripsi visi wajib diisi.');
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

  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim()) {
      showToast('error', 'Nama tujuan wajib diisi.');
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

  const handleCreateAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionTitle.trim()) {
      showToast('error', 'Nama rencana aksi wajib diisi.');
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
      showToast('error', res.error || 'Gagal menyimpan aksi.');
      return;
    }
    setActionTitle('');
    setActionTopPrio(false);
    showToast('success', 'Aksi ditambahkan ke Action Planner.');
  };

  const handleSaveDivisionWeights = () => {
    const res = updateDivisionWeights(weightDraft);
    if (!res.ok) {
      showToast('error', res.error || 'Total bobot harus 100%.');
      return;
    }
    setEditingWeights(false);
  };

  const handleAddIndicator = (divisionId: DivisionId) => {
    if (!newIndName.trim() || newIndTarget <= 0) {
      showToast('error', 'Nama indikator dan target (>0) wajib diisi.');
      return;
    }
    const ind: KPIIndicator = {
      id: `kpi-${divisionId}-${Date.now()}`,
      userId: state.profile.userId,
      divisionId,
      name: newIndName.trim(),
      target: Number(newIndTarget),
      actual: null, // Missing data starts as NOT_ASSESSED, never 0!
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
    showToast('success', 'Indikator baru ditambahkan (berstatus Belum Dinilai hingga aktual diisi).');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-teal-600 dark:text-teal-400">
            Arsitektur Arah Hidup · Horizon 10 Tahun
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Life Goals, Aksi & KPI Engine
          </h1>
        </div>

        {/* Interactive Segmented Sub-Tab Controls */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 overflow-x-auto">
          {[
            { id: 'vision', label: 'Visi 10 Tahun' },
            { id: 'goals', label: 'Hierarki Tujuan' },
            { id: 'actions', label: 'Action Planner' },
            { id: 'kpi', label: 'KPI Engine' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as typeof subTab)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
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

      {/* TAB 1: 10-YEAR LIFE VISION */}
      {subTab === 'vision' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Definisikan arah 10 tahun, nilai pribadi, dan hal yang tidak boleh dikorbankan.
            </p>
            <button
              type="button"
              onClick={() => setVisFormOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Tambah Visi
            </button>
          </div>

          {visFormOpen && (
            <form
              onSubmit={handleCreateVision}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 space-y-4"
            >
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Definisi Visi 10 Tahun Baru
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                    Aspek Visi
                  </label>
                  <select
                    value={visCategory}
                    onChange={(e) => setVisCategory(e.target.value as VisionCategory)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    {VISION_CATEGORIES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                    Tahun Target
                  </label>
                  <input
                    type="number"
                    min={2026}
                    max={2060}
                    value={visYear}
                    onChange={(e) => setVisYear(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                    Prioritas
                  </label>
                  <select
                    value={visPriority}
                    onChange={(e) => setVisPriority(e.target.value as PriorityLevel)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="high">Tinggi</option>
                    <option value="medium">Menengah</option>
                    <option value="low">Rendah</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Judul Visi
                </label>
                <input
                  type="text"
                  value={visTitle}
                  onChange={(e) => setVisTitle(e.target.value)}
                  placeholder="Contoh: Kemandirian Finansial & Waktu Berkualitas untuk Keluarga"
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-slate-400 mb-1">
                  Deskripsi Detail
                </label>
                <textarea
                  rows={3}
                  value={visDesc}
                  onChange={(e) => setVisDesc(e.target.value)}
                  placeholder="Jelaskan kondisi ideal yang ingin dicapai pada tahun target..."
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 flex-1">
                  <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    Progres Awal: {visProgress}%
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
                    className="px-3.5 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium cursor-pointer"
                  >
                    Simpan Visi
                  </button>
                </div>
              </div>
            </form>
          )}

          {state.visions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Belum ada visi 10 tahun yang ditetapkan. Mulailah dengan menuliskan kompas hidup utama Anda.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {state.visions.map((v) => {
                const catLabel =
                  VISION_CATEGORIES.find((c) => c.value === v.category)?.label || v.category;
                const linkedGoals = state.goals.filter((g) => g.visionId === v.id);
                return (
                  <div
                    key={v.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span>
                          {catLabel} · Target {v.targetYear} · Prioritas{' '}
                          {v.priority === 'high' ? 'Tinggi' : v.priority === 'medium' ? 'Menengah' : 'Rendah'}
                        </span>
                        <button
                          type="button"
                          onClick={() => deleteVision(v.id)}
                          className="text-slate-400 hover:text-rose-500 p-1 cursor-pointer"
                          title="Hapus visi"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <h3 className="mt-1.5 text-base font-semibold text-slate-900 dark:text-white">
                        {v.title}
                      </h3>
                      <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                        {v.description}
                      </p>
                    </div>

                    <div className="space-y-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400">
                          Progres 10-Tahun ({linkedGoals.length} tujuan terhubung)
                        </span>
                        <span className="font-mono font-semibold text-teal-600 dark:text-teal-400 tabular-nums">
                          {v.progress}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={v.progress}
                        onChange={(e) =>
                          upsertVision({ ...v, progress: Number(e.target.value) })
                        }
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

      {/* TAB 2: STRATEGIC GOAL HIERARCHY */}
      {subTab === 'goals' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80">
              {[
                { id: 'all', label: 'Semua Level' },
                { id: 'annual', label: 'Tahunan' },
                { id: 'quarterly', label: 'Kuartalan' },
                { id: 'monthly', label: 'Bulanan' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setGoalFilterLevel(f.id as typeof goalFilterLevel)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                    goalFilterLevel === f.id
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setGoalFormOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Tambah Tujuan
            </button>
          </div>

          {goalFormOpen && (
            <form
              onSubmit={handleCreateGoal}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 space-y-4"
            >
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Tujuan Strategis Baru
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Tingkatan</label>
                  <select
                    value={goalLevel}
                    onChange={(e) => setGoalLevel(e.target.value as GoalLevel)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="annual">Tujuan Tahunan</option>
                    <option value="quarterly">Milestone Kuartalan</option>
                    <option value="monthly">Target Bulanan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Divisi Kehidupan</label>
                  <select
                    value={goalDivision}
                    onChange={(e) => setGoalDivision(e.target.value as DivisionId)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    {state.divisions.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Terhubung ke Visi</label>
                  <select
                    value={goalVisionId}
                    onChange={(e) => setGoalVisionId(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="">— Opsional —</option>
                    {state.visions.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Induk Tujuan (Ketergantungan)</label>
                  <select
                    value={goalParentId}
                    onChange={(e) => setGoalParentId(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  >
                    <option value="">— Tidak ada induk —</option>
                    {state.goals.map((g) => (
                      <option key={g.id} value={g.id}>
                        [{g.level}] {g.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Nama Tujuan</label>
                  <input
                    type="text"
                    value={goalTitle}
                    onChange={(e) => setGoalTitle(e.target.value)}
                    placeholder="Contoh: Menyelesaikan Dana Darurat 12 Bulan"
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Tanggal Target</label>
                  <input
                    type="date"
                    value={goalTargetDate}
                    onChange={(e) => setGoalTargetDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Baseline</label>
                  <input
                    type="number"
                    value={goalBaseline}
                    onChange={(e) => setGoalBaseline(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Target</label>
                  <input
                    type="number"
                    value={goalTarget}
                    onChange={(e) => setGoalTarget(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Aktual</label>
                  <input
                    type="number"
                    value={goalActual}
                    onChange={(e) => setGoalActual(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Satuan</label>
                  <input
                    type="text"
                    value={goalUnit}
                    onChange={(e) => setGoalUnit(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Prioritas</label>
                  <select
                    value={goalPriority}
                    onChange={(e) => setGoalPriority(e.target.value as PriorityLevel)}
                    className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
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
                  className="px-3.5 py-2 rounded-lg text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium cursor-pointer"
                >
                  Simpan Tujuan
                </button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {state.goals
              .filter((g) => goalFilterLevel === 'all' || g.level === goalFilterLevel)
              .map((g) => {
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
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 sm:p-5"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {g.level === 'annual'
                            ? 'Tujuan Tahunan'
                            : g.level === 'quarterly'
                              ? 'Milestone Kuartalan'
                              : 'Target Bulanan'}{' '}
                          · {DIVISION_META[g.divisionId]?.shortName} · Target {g.targetDate}
                          {g.postponedCount > 0 ? ` · Ditunda ${g.postponedCount}x` : ''}
                        </div>
                        <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                          {g.title}
                        </h3>
                        {(linkedVision || parentGoal) && (
                          <p className="inline-flex items-center gap-1.5 text-xs text-teal-600 dark:text-teal-400">
                            <GitBranch className="w-3.5 h-3.5" />
                            {parentGoal
                              ? `Bergantung pada: ${parentGoal.title}`
                              : `Terhubung ke Visi: ${linkedVision?.title}`}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            upsertGoal({
                              ...g,
                              status: g.status === 'completed' ? 'active' : 'completed',
                              actualValue: g.status === 'completed' ? g.actualValue : g.targetValue,
                            })
                          }
                          title="Tandai selesai"
                          className="p-2 rounded-lg text-slate-500 hover:text-emerald-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => postponeGoal(g.id)}
                          title="Tunda tujuan"
                          className="p-2 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Clock className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => upsertGoal({ ...g, status: 'cancelled' })}
                          title="Batalkan tujuan"
                          className="p-2 rounded-lg text-slate-500 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteGoal(g.id)}
                          title="Hapus permanen"
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-col sm:flex-row sm:items-center gap-3">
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
                            {g.actualValue.toLocaleString('id-ID')} / {g.targetValue.toLocaleString('id-ID')}{' '}
                            {g.unit} ({pct}%)
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              g.status === 'completed'
                                ? 'bg-emerald-500'
                                : g.status === 'postponed'
                                  ? 'bg-amber-500'
                                  : 'bg-teal-500'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <label className="text-xs text-slate-500">Aktual:</label>
                        <input
                          type="number"
                          value={g.actualValue}
                          onChange={(e) =>
                            upsertGoal({ ...g, actualValue: Number(e.target.value) || 0 })
                          }
                          className="w-28 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* TAB 3: ACTION PLANNER (MAX 3 ACTIVE TOP PRIORITIES) */}
      {subTab === 'actions' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Tambah Aksi Terintegrasi
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Prioritas Utama Aktif saat ini:{' '}
                  <strong className="font-mono text-teal-600 dark:text-teal-400">
                    {activeTopPriorityCount}/3
                  </strong>{' '}
                  (dibatasi maksimal 3 agar fokus berkelanjutan)
                </p>
              </div>
            </div>

            <form onSubmit={handleCreateAction} className="space-y-3.5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={actionTitle}
                  onChange={(e) => setActionTitle(e.target.value)}
                  placeholder="Aksi konkret yang dapat diselesaikan..."
                  className="md:col-span-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-sm text-slate-900 dark:text-white"
                />
                <input
                  type="date"
                  value={actionDeadline}
                  onChange={(e) => setActionDeadline(e.target.value)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2.5 text-sm font-mono text-slate-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <select
                  value={actionHorizon}
                  onChange={(e) => setActionHorizon(e.target.value as ActionHorizon)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                >
                  <option value="daily">Tugas Harian</option>
                  <option value="weekly">Prioritas Mingguan</option>
                  <option value="monthly">Rencana Bulanan</option>
                </select>
                <select
                  value={actionDivision}
                  onChange={(e) => setActionDivision(e.target.value as DivisionId)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                >
                  {state.divisions.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
                <select
                  value={actionGoalId}
                  onChange={(e) => setActionGoalId(e.target.value)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                >
                  <option value="">Tautkan Tujuan (Opsional)</option>
                  {state.goals.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.title}
                    </option>
                  ))}
                </select>
                <select
                  value={actionKpiId}
                  onChange={(e) => setActionKpiId(e.target.value)}
                  className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
                >
                  <option value="">Tautkan KPI (Opsional)</option>
                  {state.kpis
                    .filter((k) => k.period === state.activePeriod)
                    .map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.name}
                      </option>
                    ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={actionTopPrio}
                    onChange={(e) => setActionTopPrio(e.target.checked)}
                    className="rounded accent-teal-600"
                  />
                  Jadikan Prioritas Utama (Maks. 3 aktif)
                </label>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium cursor-pointer"
                >
                  Tambahkan Aksi
                </button>
              </div>
            </form>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 w-fit">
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
                className={`px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer ${
                  actionFilter === f.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 divide-y divide-slate-100 dark:divide-slate-800/80">
            {state.actions
              .filter((a) => actionFilter === 'all' || a.horizon === actionFilter)
              .map((act: ActionPlan) => {
                const nextStatus =
                  act.status === 'todo'
                    ? 'in_progress'
                    : act.status === 'in_progress'
                      ? 'done'
                      : 'todo';
                return (
                  <div
                    key={act.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          const res = upsertAction({ ...act, status: nextStatus });
                          if (!res.ok) showToast('error', res.error || 'Batas prioritas.');
                        }}
                        className={`mt-0.5 cursor-pointer ${
                          act.status === 'done'
                            ? 'text-emerald-500'
                            : act.status === 'in_progress'
                              ? 'text-teal-500'
                              : 'text-slate-400 hover:text-teal-500'
                        }`}
                        title="Ubah status aksi"
                      >
                        <CheckCircle2 className="w-5 h-5" />
                      </button>
                      <div>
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

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => {
                          const res = upsertAction({ ...act, isTopPriority: !act.isTopPriority });
                          if (!res.ok) showToast('error', res.error || 'Maksimal 3 prioritas.');
                        }}
                        className={`p-2 rounded-lg cursor-pointer ${
                          act.isTopPriority
                            ? 'text-amber-500 bg-amber-500/10'
                            : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                        title="Tandai Prioritas Utama (maks 3)"
                      >
                        <Star className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteAction(act.id)}
                        className="p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        title="Hapus aksi"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* TAB 4: DYNAMIC LIFE KPI ENGINE */}
      {subTab === 'kpi' && (
        <div className="space-y-5">
          {/* Overall Weight & Normalization Summary */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  Life KPI Engine · Periode {state.activePeriod}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Skor Keseluruhan:{' '}
                  <strong className="font-mono text-teal-600 dark:text-teal-400">
                    {kpiEvaluation.overallScore !== null
                      ? `${kpiEvaluation.overallScore}%`
                      : 'BELUM DINILAI'}
                  </strong>{' '}
                  · Cakupan Data:{' '}
                  <strong className="font-mono">{kpiEvaluation.dataCoveragePercent}%</strong> (
                  {kpiEvaluation.measuredIndicatorsCount}/{kpiEvaluation.totalIndicatorsCount}{' '}
                  indikator) · Total Bobot Divisi:{' '}
                  <strong className="font-mono">
                    {kpiEvaluation.divisionWeightValidation.total}%
                  </strong>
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
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Atur Bobot 7 Divisi
              </button>
            </div>

            {editingWeights && (
              <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {state.divisions.map((d) => (
                    <div key={d.id} className="flex items-center justify-between gap-2 text-xs">
                      <label className="text-slate-700 dark:text-slate-300 truncate">{d.shortName}</label>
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
                          className="w-16 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 text-right font-mono tabular-nums text-slate-900 dark:text-white"
                        />
                        <span className="text-slate-400">%</span>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-between pt-2">
                  <p
                    className={`text-xs font-mono ${
                      Math.abs(weightDraftTotal - 100) < 0.01
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    Total Bobot: {weightDraftTotal}%{' '}
                    {Math.abs(weightDraftTotal - 100) < 0.01 ? '(Valid)' : '(Wajib tepat 100%)'}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingWeights(false)}
                      className="px-3 py-1.5 text-xs text-slate-500 cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      disabled={Math.abs(weightDraftTotal - 100) >= 0.01}
                      onClick={handleSaveDivisionWeights}
                      className="px-4 py-1.5 rounded-lg bg-teal-600 disabled:opacity-40 text-white text-xs font-medium cursor-pointer"
                    >
                      Simpan Bobot
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Division Accordions */}
          <div className="space-y-3">
            {kpiEvaluation.divisions.map((div) => {
              const isOpen = expandedDiv === div.divisionId;
              const rawIndicators = state.kpis.filter(
                (k) => k.divisionId === div.divisionId && k.period === state.activePeriod
              );
              return (
                <div
                  key={div.divisionId}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedDiv(div.divisionId)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
                  >
                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                        {div.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Bobot Divisi {div.weight}% · Terukur {div.measuredCount}/{div.totalCount} ·
                        Total Bobot Indikator{' '}
                        <span
                          className={
                            div.indicatorWeightValid
                              ? 'text-emerald-600 dark:text-emerald-400 font-mono'
                              : 'text-rose-600 dark:text-rose-400 font-mono font-semibold'
                          }
                        >
                          {div.indicatorWeightTotal}%
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                        {div.score !== null ? `${div.score}%` : 'Belum Dinilai'}
                      </span>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-5 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-4">
                      {!div.indicatorWeightValid && (
                        <p className="text-xs text-rose-600 dark:text-rose-400">
                          Peringatan Validasi: Total bobot indikator divisi ini saat ini{' '}
                          {div.indicatorWeightTotal}%. Sesuaikan bobot agar berjumlah tepat 100%.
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
                                <p className="text-xs text-slate-500 dark:text-slate-400">
                                  Satuan: {ind.unit} ·{' '}
                                  {ind.allowOverachievement ? 'Boleh >100%' : 'Maks. 100%'}
                                </p>
                              </div>

                              <div className="lg:col-span-2">
                                <label className="block text-[11px] text-slate-400 mb-0.5">
                                  Target
                                </label>
                                <input
                                  type="number"
                                  min={0.1}
                                  step="any"
                                  value={ind.target}
                                  onChange={(e) =>
                                    upsertKpiIndicator({
                                      ...ind,
                                      target: Math.max(0.1, Number(e.target.value) || 0.1),
                                    })
                                  }
                                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 dark:text-white"
                                />
                              </div>

                              <div className="lg:col-span-2">
                                <label className="block text-[11px] text-slate-400 mb-0.5">
                                  Aktual (Kosong = Belum Dinilai)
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
                                  }}
                                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 dark:text-white"
                                />
                              </div>

                              <div className="lg:col-span-2">
                                <label className="block text-[11px] text-slate-400 mb-0.5">
                                  Bobot (%)
                                </label>
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  value={ind.weight}
                                  onChange={(e) =>
                                    upsertKpiIndicator({
                                      ...ind,
                                      weight: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                                    })
                                  }
                                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 dark:text-white"
                                />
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
                                    : 'Belum Dinilai'}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => deleteKpiIndicator(ind.id)}
                                  className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                                  title="Hapus indikator"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Quick Add Indicator Row */}
                      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-6 gap-2.5 items-end">
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] text-slate-400 mb-1">
                            Tambah Indikator Baru
                          </label>
                          <input
                            type="text"
                            value={newIndName}
                            onChange={(e) => setNewIndName(e.target.value)}
                            placeholder="Nama indikator KPI..."
                            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-400 mb-1">Target</label>
                          <input
                            type="number"
                            value={newIndTarget}
                            onChange={(e) => setNewIndTarget(Number(e.target.value))}
                            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-400 mb-1">Satuan</label>
                          <input
                            type="text"
                            value={newIndUnit}
                            onChange={(e) => setNewIndUnit(e.target.value)}
                            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] text-slate-400 mb-1">Bobot %</label>
                          <input
                            type="number"
                            value={newIndWeight}
                            onChange={(e) => setNewIndWeight(Number(e.target.value))}
                            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAddIndicator(div.divisionId)}
                          className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium cursor-pointer"
                        >
                          + Tambah
                        </button>
                      </div>
                      <label className="inline-flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newIndOver}
                          onChange={(e) => setNewIndOver(e.target.checked)}
                          className="accent-teal-600"
                        />
                        Izinkan capaian melampaui 100% (overachievement) untuk indikator baru
                      </label>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
