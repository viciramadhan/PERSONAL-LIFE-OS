import { r as __toESM } from "./rolldown-runtime-nwr4M8im.js";
import { _ as ResponsiveContainer, a as YAxis, d as Radar, f as PolarAngleAxis, g as Legend, h as Tooltip, i as LineChart, l as Line, m as PolarGrid, n as RadarChart, o as XAxis, p as PolarRadiusAxis, r as BarChart, s as Bar, u as CartesianGrid, y as require_react } from "./vendor-charts-B_4TAGP5.js";
import { $ as Check, A as Lock, C as Plus, I as FileSpreadsheet, P as GitBranch, Q as ChevronDown, R as EyeOff, U as Clock, Y as CircleCheck, Z as ChevronUp, _ as ShieldCheck, b as Search, h as SlidersHorizontal, s as TriangleAlert, u as Trash2, w as PenLine, x as RotateCcw, z as Download } from "./vendor-icons-CCO6YeFA.js";
import { a as ConfirmDialog, b as DIVISION_META, c as formatPeriodLabel, d as require_jsx_runtime, h as exportSnapshotsAndTransactionsToCSV, k as formatIDR, m as exportLifeDataToJSON, o as EmptyStateCard, s as InfoTooltip, u as useLifeOS, v as calculatePriorityGap, y as classifyPriorityGap } from "./index-C2a1xyw2.js";
// src/views/ProgressView.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var VISION_CATEGORIES = [
	{
		value: "visi_utama",
		label: "Visi Hidup 10 Tahun"
	},
	{
		value: "finansial",
		label: "Kondisi Keuangan"
	},
	{
		value: "keluarga",
		label: "Harapan Keluarga"
	},
	{
		value: "kesehatan",
		label: "Tujuan Kesehatan"
	},
	{
		value: "karier",
		label: "Karier & Kontribusi"
	},
	{
		value: "pengembangan_diri",
		label: "Pengembangan Diri"
	},
	{
		value: "gaya_hidup",
		label: "Gaya Hidup Diinginkan"
	},
	{
		value: "nilai_pribadi",
		label: "Nilai Pribadi"
	},
	{
		value: "tidak_dikorbankan",
		label: "Hal yang Tidak Dikorbankan"
	}
];
var ProgressView = ({ initialSubTab }) => {
	const { state, kpiEvaluation, lifeBalance, alerts, updateDivisionWeights, upsertKpiIndicator, deleteKpiIndicator, upsertVision, deleteVision, upsertGoal, postponeGoal, deleteGoal, upsertBalanceAssessment, finalizeCurrentMonthSnapshot, correctSnapshot, setAlertStatus, showToast } = useLifeOS();
	const resolveSubTab = (raw) => {
		if (raw === "visi" || raw === "vision") return "visi";
		if (raw === "keseimbangan" || raw === "balance") return "keseimbangan";
		if (raw === "indikator" || raw === "kpi") return "indikator";
		if (raw === "rekap" || raw === "warnings" || raw === "history") return "rekap";
		return "target";
	};
	const [subTab, setSubTab] = (0, import_react.useState)(() => resolveSubTab(initialSubTab));
	(0, import_react.useEffect)(() => {
		if (initialSubTab) setSubTab(resolveSubTab(initialSubTab));
	}, [initialSubTab]);
	const [autosaveNote, setAutosaveNote] = (0, import_react.useState)(null);
	const flashAutosave = (msg = "Tersimpan otomatis") => {
		setAutosaveNote(msg);
		window.setTimeout(() => setAutosaveNote(null), 1800);
	};
	const [confirmAction, setConfirmAction] = (0, import_react.useState)(null);
	const [goalFormOpen, setGoalFormOpen] = (0, import_react.useState)(false);
	const [goalLevel, setGoalLevel] = (0, import_react.useState)("annual");
	const [goalDivision, setGoalDivision] = (0, import_react.useState)("financial");
	const [goalVisionId, setGoalVisionId] = (0, import_react.useState)("");
	const [goalParentId, setGoalParentId] = (0, import_react.useState)("");
	const [goalTitle, setGoalTitle] = (0, import_react.useState)("");
	const [goalDesc, setGoalDesc] = (0, import_react.useState)("");
	const [goalBaseline, setGoalBaseline] = (0, import_react.useState)(0);
	const [goalTarget, setGoalTarget] = (0, import_react.useState)(100);
	const [goalActual, setGoalActual] = (0, import_react.useState)(0);
	const [goalUnit, setGoalUnit] = (0, import_react.useState)("%");
	const [goalPriority, setGoalPriority] = (0, import_react.useState)("high");
	const [goalTargetDate, setGoalTargetDate] = (0, import_react.useState)("2026-12-31");
	const [goalFilterLevel, setGoalFilterLevel] = (0, import_react.useState)("all");
	const [goalSearch, setGoalSearch] = (0, import_react.useState)("");
	const [visFormOpen, setVisFormOpen] = (0, import_react.useState)(false);
	const [visCategory, setVisCategory] = (0, import_react.useState)("visi_utama");
	const [visTitle, setVisTitle] = (0, import_react.useState)("");
	const [visDesc, setVisDesc] = (0, import_react.useState)("");
	const [visYear, setVisYear] = (0, import_react.useState)(2036);
	const [visPriority, setVisPriority] = (0, import_react.useState)("high");
	const [visProgress, setVisProgress] = (0, import_react.useState)(20);
	const [editingWeights, setEditingWeights] = (0, import_react.useState)(false);
	const [weightDraft, setWeightDraft] = (0, import_react.useState)(() => {
		const map = {};
		for (const d of state.divisions) map[d.id] = d.weight;
		return map;
	});
	const [expandedDiv, setExpandedDiv] = (0, import_react.useState)("health");
	const [newIndName, setNewIndName] = (0, import_react.useState)("");
	const [newIndTarget, setNewIndTarget] = (0, import_react.useState)(10);
	const [newIndUnit, setNewIndUnit] = (0, import_react.useState)("sesi");
	const [newIndWeight, setNewIndWeight] = (0, import_react.useState)(20);
	const [newIndOver, setNewIndOver] = (0, import_react.useState)(false);
	const [snapNote, setSnapNote] = (0, import_react.useState)("");
	const [historyGranularity, setHistoryGranularity] = (0, import_react.useState)("monthly");
	const [correctingPeriod, setCorrectingPeriod] = (0, import_react.useState)(null);
	const [corrField, setCorrField] = (0, import_react.useState)("summaryNote");
	const [corrValue, setCorrValue] = (0, import_react.useState)("");
	const [corrReason, setCorrReason] = (0, import_react.useState)("");
	const activeAlertsCount = (0, import_react.useMemo)(() => alerts.filter((a) => a.status === "active").length, [alerts]);
	const filteredGoals = (0, import_react.useMemo)(() => {
		return state.goals.filter((g) => {
			if (goalFilterLevel !== "all" && g.level !== goalFilterLevel) return false;
			if (goalSearch.trim()) {
				const q = goalSearch.trim().toLowerCase();
				return g.title.toLowerCase().includes(q) || g.description.toLowerCase().includes(q) || (DIVISION_META[g.divisionId]?.shortName || "").toLowerCase().includes(q);
			}
			return true;
		});
	}, [
		goalFilterLevel,
		goalSearch,
		state.goals
	]);
	const weightDraftTotal = (0, import_react.useMemo)(() => Math.round(Object.values(weightDraft).reduce((acc, v) => acc + (Number(v) || 0), 0) * 100) / 100, [weightDraft]);
	const radarData = (0, import_react.useMemo)(() => {
		return kpiEvaluation.divisions.map((div) => {
			const bal = lifeBalance.items.find((b) => b.divisionId === div.divisionId);
			return {
				aspek: div.shortName,
				skor: div.score ?? 0,
				kepuasan: bal ? bal.satisfaction * 20 : 0,
				jam: bal?.hoursPerWeek ?? 0
			};
		});
	}, [kpiEvaluation.divisions, lifeBalance.items]);
	const historySeries = (0, import_react.useMemo)(() => {
		const sorted = [...state.snapshots].sort((a, b) => a.period.localeCompare(b.period));
		if (historyGranularity === "monthly") return sorted.map((s) => ({
			label: s.period,
			kondisi: s.overallKpiScore,
			keseimbangan: s.lifeBalanceScore,
			netWorthJt: Math.round(s.netWorth / 1e6)
		}));
		const groups = /* @__PURE__ */ new Map();
		for (const s of sorted) {
			const year = s.period.slice(0, 4);
			const month = Number(s.period.slice(5, 7));
			const key = historyGranularity === "quarterly" ? `${year} Q${Math.ceil(month / 3)}` : year;
			const g = groups.get(key) || {
				kpis: [],
				bals: [],
				netWorth: 0
			};
			if (s.overallKpiScore !== null) g.kpis.push(s.overallKpiScore);
			if (s.lifeBalanceScore !== null) g.bals.push(s.lifeBalanceScore);
			g.netWorth = s.netWorth;
			groups.set(key, g);
		}
		return Array.from(groups.entries()).map(([label, g]) => ({
			label,
			kondisi: g.kpis.length > 0 ? Math.round(g.kpis.reduce((a, b) => a + b, 0) / g.kpis.length * 10) / 10 : null,
			keseimbangan: g.bals.length > 0 ? Math.round(g.bals.reduce((a, b) => a + b, 0) / g.bals.length * 10) / 10 : null,
			netWorthJt: Math.round(g.netWorth / 1e6)
		}));
	}, [historyGranularity, state.snapshots]);
	const currentPeriodLocked = (0, import_react.useMemo)(() => state.snapshots.some((s) => s.period === state.activePeriod), [state.activePeriod, state.snapshots]);
	const handleCreateGoal = (e) => {
		e.preventDefault();
		if (!goalTitle.trim()) {
			showToast("error", "Tuliskan nama target terlebih dahulu.");
			return;
		}
		const newGoal = {
			id: `goal-${Date.now()}`,
			userId: state.profile.userId,
			level: goalLevel,
			visionId: goalVisionId || void 0,
			parentId: goalParentId || void 0,
			divisionId: goalDivision,
			title: goalTitle.trim(),
			description: goalDesc.trim(),
			startDate: `${state.activePeriod}-01`,
			targetDate: goalTargetDate,
			baseline: Number(goalBaseline) || 0,
			targetValue: Number(goalTarget) || 100,
			actualValue: Number(goalActual) || 0,
			unit: goalUnit.trim() || "%",
			priority: goalPriority,
			status: "active",
			postponedCount: 0,
			evidence: "",
			dependencyIds: goalParentId ? [goalParentId] : [],
			createdAt: (/* @__PURE__ */ new Date()).toISOString(),
			updatedAt: (/* @__PURE__ */ new Date()).toISOString()
		};
		upsertGoal(newGoal);
		setGoalTitle("");
		setGoalDesc("");
		setGoalFormOpen(false);
	};
	const handleCreateVision = (e) => {
		e.preventDefault();
		if (!visTitle.trim() || !visDesc.trim()) {
			showToast("error", "Judul dan penjelasan visi wajib diisi.");
			return;
		}
		const newVision = {
			id: `vis-${Date.now()}`,
			userId: state.profile.userId,
			category: visCategory,
			title: visTitle.trim(),
			description: visDesc.trim(),
			targetYear: Number(visYear) || 2036,
			priority: visPriority,
			progress: Math.min(100, Math.max(0, Number(visProgress) || 0)),
			linkedGoalIds: [],
			createdAt: (/* @__PURE__ */ new Date()).toISOString(),
			updatedAt: (/* @__PURE__ */ new Date()).toISOString()
		};
		upsertVision(newVision);
		setVisTitle("");
		setVisDesc("");
		setVisFormOpen(false);
	};
	const handleSaveDivisionWeights = () => {
		const res = updateDivisionWeights(weightDraft);
		if (!res.ok) {
			showToast("error", res.error || "Total bobot harus tepat 100%.");
			return;
		}
		setEditingWeights(false);
	};
	const handleAddIndicator = (divisionId) => {
		if (!newIndName.trim() || newIndTarget <= 0) {
			showToast("error", "Isi nama indikator dan angka target (> 0).");
			return;
		}
		const ind = {
			id: `kpi-${divisionId}-${Date.now()}`,
			userId: state.profile.userId,
			divisionId,
			name: newIndName.trim(),
			target: Number(newIndTarget),
			actual: null,
			unit: newIndUnit.trim() || "unit",
			weight: Number(newIndWeight) || 0,
			allowOverachievement: newIndOver,
			period: state.activePeriod,
			evidence: "",
			notes: "",
			createdAt: (/* @__PURE__ */ new Date()).toISOString(),
			updatedAt: (/* @__PURE__ */ new Date()).toISOString()
		};
		upsertKpiIndicator(ind);
		setNewIndName("");
		showToast("success", "Indikator baru ditambahkan (berstatus Belum Diisi hingga Anda memasukkan hasil).");
	};
	const triggerDownload = (filename, content, mime) => {
		const blob = new Blob([content], { type: mime });
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		a.href = url;
		a.download = filename;
		document.body.appendChild(a);
		a.click();
		document.body.removeChild(a);
		URL.revokeObjectURL(url);
		showToast("success", `File ${filename} berhasil diunduh.`);
	};
	const handleRequestLockSnapshot = () => {
		setConfirmAction({
			title: `Kunci Rekap ${formatPeriodLabel(state.activePeriod)}?`,
			description: "Setelah dikunci, catatan rekap bulan ini disimpan permanen agar riwayat perkembangan Anda tidak berubah secara tidak sengaja. Jika perlu perbaikan nanti, tetap tersedia menu Koreksi Beraudit.",
			confirmLabel: "Ya, Kunci Rekap Bulan Ini",
			tone: "primary",
			onConfirm: () => {
				const res = finalizeCurrentMonthSnapshot(snapNote);
				if (!res.ok) showToast("error", res.error || "Gagal mengunci rekap bulanan.");
				else setSnapNote("");
				setConfirmAction(null);
			}
		});
	};
	const handleCorrectionSubmit = (e) => {
		e.preventDefault();
		if (!correctingPeriod) return;
		const val = corrField === "summaryNote" ? corrValue : Number(corrValue);
		if (corrField !== "summaryNote" && !Number.isFinite(val)) {
			showToast("error", "Masukkan angka yang valid.");
			return;
		}
		const res = correctSnapshot(correctingPeriod, corrField, val, corrReason);
		if (!res.ok) {
			showToast("error", res.error || "Koreksi gagal disimpan.");
			return;
		}
		setCorrectingPeriod(null);
		setCorrValue("");
		setCorrReason("");
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col sm:flex-row sm:items-end justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs font-medium text-teal-600 dark:text-teal-400",
						children: ["Perkembangan · ", formatPeriodLabel(state.activePeriod)]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white",
						children: "Target, Keseimbangan & Kemajuan Hidup"
					})] }), autosaveNote && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-xs font-medium text-teal-600 dark:text-teal-400",
						children: autosaveNote
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 overflow-x-auto",
					children: [
						{
							id: "target",
							label: "Target Utama"
						},
						{
							id: "visi",
							label: "Visi 10 Tahun"
						},
						{
							id: "keseimbangan",
							label: "Keseimbangan"
						},
						{
							id: "indikator",
							label: "Indikator & Bobot"
						},
						{
							id: "rekap",
							label: activeAlertsCount > 0 ? `Peringatan & Rekap (${activeAlertsCount})` : "Peringatan & Rekap"
						}
					].map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setSubTab(t.id),
						className: `min-h-[40px] px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${subTab === t.id ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs" : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"}`,
						children: t.label
					}, t.id))
				})]
			}),
			subTab === "target" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800",
								children: [
									{
										id: "all",
										label: "Semua"
									},
									{
										id: "annual",
										label: "Tahunan"
									},
									{
										id: "quarterly",
										label: "Kuartalan"
									},
									{
										id: "monthly",
										label: "Bulanan"
									}
								].map((f) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setGoalFilterLevel(f.id),
									className: `min-h-[36px] px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${goalFilterLevel === f.id ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs" : "text-slate-500"}`,
									children: f.label
								}, f.id))
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative flex-1 sm:w-56",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "search",
									value: goalSearch,
									onChange: (e) => setGoalSearch(e.target.value),
									placeholder: "Cari target...",
									className: "w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-1.5 text-sm text-slate-900 dark:text-white"
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setGoalFormOpen((v) => !v),
							className: "min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium whitespace-nowrap cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-4 h-4" }), goalFormOpen ? "Tutup Form" : "Tambah Target"]
						})]
					}),
					goalFormOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleCreateGoal,
						className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-semibold text-slate-900 dark:text-white",
								children: "Target Utama Baru"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs text-slate-500 mb-1",
										children: "Jangka Waktu"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: goalLevel,
										onChange: (e) => setGoalLevel(e.target.value),
										className: "w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "annual",
												children: "Target Tahunan"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "quarterly",
												children: "Target Kuartalan (3 Bln)"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "monthly",
												children: "Target Bulanan"
											})
										]
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs text-slate-500 mb-1",
										children: "Aspek Kehidupan"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
										value: goalDivision,
										onChange: (e) => setGoalDivision(e.target.value),
										className: "w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white",
										children: state.divisions.map((d) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: d.id,
											children: d.shortName
										}, d.id))
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs text-slate-500 mb-1",
										children: "Terhubung ke Visi (Opsional)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: goalVisionId,
										onChange: (e) => setGoalVisionId(e.target.value),
										className: "w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "",
											children: "Tidak dihubungkan"
										}), state.visions.map((v) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: v.id,
											children: v.title
										}, v.id))]
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs text-slate-500 mb-1",
										children: "Bagian dari Target (Opsional)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: goalParentId,
										onChange: (e) => setGoalParentId(e.target.value),
										className: "w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "",
											children: "Berdiri sendiri"
										}), state.goals.map((g) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: g.id,
											children: g.title
										}, g.id))]
									})] })
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 md:grid-cols-2 gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs text-slate-500 mb-1",
									children: "Nama Target"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: goalTitle,
									onChange: (e) => setGoalTitle(e.target.value),
									placeholder: "Contoh: Mengumpulkan Dana Darurat 12 Bulan",
									className: "w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs text-slate-500 mb-1",
									children: "Tanggal Target"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "date",
									value: goalTargetDate,
									onChange: (e) => setGoalTargetDate(e.target.value),
									className: "w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
								})] })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 sm:grid-cols-5 gap-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs text-slate-500 mb-1",
										children: "Nilai Awal"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										value: goalBaseline,
										onChange: (e) => setGoalBaseline(Number(e.target.value)),
										className: "w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs text-slate-500 mb-1",
										children: "Angka Target"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										value: goalTarget,
										onChange: (e) => setGoalTarget(Number(e.target.value)),
										className: "w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs text-slate-500 mb-1",
										children: "Saat Ini"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										value: goalActual,
										onChange: (e) => setGoalActual(Number(e.target.value)),
										className: "w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs text-slate-500 mb-1",
										children: "Satuan"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: goalUnit,
										onChange: (e) => setGoalUnit(e.target.value),
										placeholder: "%, juta, buku",
										className: "w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs text-slate-500 mb-1",
										children: "Prioritas"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: goalPriority,
										onChange: (e) => setGoalPriority(e.target.value),
										className: "w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "high",
												children: "Tinggi"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "medium",
												children: "Menengah"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "low",
												children: "Rendah"
											})
										]
									})] })
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-end gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setGoalFormOpen(false),
									className: "min-h-[44px] px-4 py-2 text-sm text-slate-500 cursor-pointer",
									children: "Batal"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "submit",
									className: "min-h-[44px] px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium cursor-pointer",
									children: "Simpan Target"
								})]
							})
						]
					}),
					filteredGoals.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyStateCard, {
						title: "Belum ada target utama di filter ini",
						description: "Tetapkan target tahunan, kuartalan, atau bulanan yang jelas agar tindakan harian Anda memiliki arah.",
						actionLabel: "Buat Target Pertama",
						onAction: () => setGoalFormOpen(true)
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-3",
						children: filteredGoals.map((g) => {
							const denom = g.targetValue - g.baseline;
							const pct = g.status === "completed" ? 100 : denom > 0 ? Math.min(100, Math.max(0, Math.round((g.actualValue - g.baseline) / denom * 100))) : 0;
							const parentGoal = state.goals.find((p) => p.id === g.parentId);
							const linkedVision = state.visions.find((v) => v.id === g.visionId);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 space-y-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-col sm:flex-row sm:items-start justify-between gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-xs text-slate-500 dark:text-slate-400",
												children: [
													g.level === "annual" ? "Target Tahunan" : g.level === "quarterly" ? "Target Kuartalan" : "Target Bulanan",
													" ",
													"· ",
													DIVISION_META[g.divisionId]?.shortName,
													" · Batas ",
													g.targetDate,
													g.postponedCount > 0 ? ` · Ditunda ${g.postponedCount}x` : ""
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
												className: "text-base font-semibold text-slate-900 dark:text-white",
												children: g.title
											}),
											(linkedVision || parentGoal) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "inline-flex items-center gap-1.5 text-xs text-teal-600 dark:text-teal-400",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(GitBranch, { className: "w-3.5 h-3.5" }), parentGoal ? `Bagian dari: ${parentGoal.title}` : `Mendukung Visi: ${linkedVision?.title}`]
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1 shrink-0",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => upsertGoal({
													...g,
													status: g.status === "completed" ? "active" : "completed",
													actualValue: g.status === "completed" ? g.actualValue : g.targetValue
												}),
												"aria-label": "Tandai selesai",
												title: "Tandai selesai",
												className: "min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-slate-500 hover:text-emerald-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-4 h-4" })
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => postponeGoal(g.id),
												"aria-label": "Tunda target",
												title: "Tunda target",
												className: "min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-slate-500 hover:text-amber-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-4 h-4" })
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => setConfirmAction({
													title: "Hapus target utama?",
													description: `Target "${g.title}" akan dihapus secara permanen.`,
													confirmLabel: "Ya, Hapus",
													onConfirm: () => {
														deleteGoal(g.id);
														setConfirmAction(null);
													}
												}),
												"aria-label": "Hapus target",
												title: "Hapus target",
												className: "min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-4 h-4" })
											})
										]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-col sm:flex-row sm:items-center gap-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between text-xs mb-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-slate-500 dark:text-slate-400",
												children: [
													"Status:",
													" ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
														className: "text-slate-800 dark:text-slate-200",
														children: g.status === "active" ? "Aktif" : g.status === "completed" ? "Selesai" : g.status === "postponed" ? "Ditunda" : "Dibatalkan"
													})
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono tabular-nums text-slate-700 dark:text-slate-300",
												children: [
													g.actualValue.toLocaleString("id-ID"),
													" /",
													" ",
													g.targetValue.toLocaleString("id-ID"),
													" ",
													g.unit,
													" (",
													pct,
													"%)"
												]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: `h-full rounded-full ${g.status === "completed" ? "bg-emerald-500" : g.status === "postponed" ? "bg-amber-500" : "bg-teal-600"}`,
												style: { width: `${pct}%` }
											})
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2 shrink-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "text-xs text-slate-500",
											children: "Perbarui capaian:"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "number",
											value: g.actualValue,
											onChange: (e) => {
												upsertGoal({
													...g,
													actualValue: Number(e.target.value) || 0
												});
												flashAutosave("Capaian diperbarui");
											},
											className: "w-28 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
										})]
									})]
								})]
							}, g.id);
						})
					})
				]
			}),
			subTab === "visi" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-slate-600 dark:text-slate-400",
							children: "Tuliskan gambaran hidup yang ingin Anda bangun dalam 10 tahun beserta nilai yang tidak boleh dikorbankan."
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setVisFormOpen((v) => !v),
							className: "min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium whitespace-nowrap cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-4 h-4" }), visFormOpen ? "Tutup Form" : "Tambah Visi"]
						})]
					}),
					visFormOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleCreateVision,
						className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-semibold text-slate-900 dark:text-white",
								children: "Visi 10 Tahun Baru"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 md:grid-cols-3 gap-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs text-slate-500 mb-1",
										children: "Bidang Visi"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
										value: visCategory,
										onChange: (e) => setVisCategory(e.target.value),
										className: "w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white",
										children: VISION_CATEGORIES.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: c.value,
											children: c.label
										}, c.value))
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs text-slate-500 mb-1",
										children: "Tahun Target"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										min: 2026,
										max: 2060,
										value: visYear,
										onChange: (e) => setVisYear(Number(e.target.value)),
										className: "w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs text-slate-500 mb-1",
										children: "Prioritas"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: visPriority,
										onChange: (e) => setVisPriority(e.target.value),
										className: "w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "high",
												children: "Tinggi"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "medium",
												children: "Menengah"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "low",
												children: "Rendah"
											})
										]
									})] })
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs text-slate-500 mb-1",
								children: "Judul Visi"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: visTitle,
								onChange: (e) => setVisTitle(e.target.value),
								placeholder: "Contoh: Keluarga harmonis dan keuangan mandiri pada usia 40",
								className: "w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs text-slate-500 mb-1",
								children: "Penjelasan Singkat"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
								rows: 3,
								value: visDesc,
								onChange: (e) => setVisDesc(e.target.value),
								placeholder: "Ceritakan seperti apa keseharian yang ingin Anda jalani saat visi ini terwujud...",
								className: "w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-3 flex-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-xs text-slate-500 whitespace-nowrap",
										children: [
											"Progres saat ini: ",
											visProgress,
											"%"
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "range",
										min: 0,
										max: 100,
										value: visProgress,
										onChange: (e) => setVisProgress(Number(e.target.value)),
										className: "w-full accent-teal-600"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setVisFormOpen(false),
										className: "min-h-[44px] px-4 py-2 text-sm text-slate-500 cursor-pointer",
										children: "Batal"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "submit",
										className: "min-h-[44px] px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium cursor-pointer",
										children: "Simpan Visi"
									})]
								})]
							})
						]
					}),
					state.visions.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyStateCard, {
						title: "Belum ada visi 10 tahun",
						description: "Mulailah dengan menuliskan 1 atau 2 gambaran besar yang paling berarti bagi hidup Anda dalam 10 tahun ke depan.",
						actionLabel: "Tulis Visi Pertama",
						onAction: () => setVisFormOpen(true)
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-1 md:grid-cols-2 gap-4",
						children: state.visions.map((v) => {
							const catLabel = VISION_CATEGORIES.find((c) => c.value === v.category)?.label || v.category;
							const linkedGoals = state.goals.filter((g) => g.visionId === v.id);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 flex flex-col justify-between gap-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-2 text-xs text-slate-500",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
											catLabel,
											" · Target ",
											v.targetYear
										] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setConfirmAction({
												title: "Hapus visi ini?",
												description: `Visi "${v.title}" akan dihapus dari daftar visi Anda.`,
												confirmLabel: "Ya, Hapus",
												onConfirm: () => {
													deleteVision(v.id);
													setConfirmAction(null);
												}
											}),
											"aria-label": `Hapus visi ${v.title}`,
											className: "min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-4 h-4" })
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "mt-1 text-base font-semibold text-slate-900 dark:text-white",
										children: v.title
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed",
										children: v.description
									})
								] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-slate-500",
											children: [
												"Kemajuan (",
												linkedGoals.length,
												" target terhubung)"
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-mono font-semibold text-teal-600 dark:text-teal-400",
											children: [v.progress, "%"]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "range",
										min: 0,
										max: 100,
										value: v.progress,
										onChange: (e) => {
											upsertVision({
												...v,
												progress: Number(e.target.value)
											});
											flashAutosave();
										},
										className: "w-full accent-teal-600 cursor-pointer"
									})]
								})]
							}, v.id);
						})
					})
				]
			}),
			subTab === "keseimbangan" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-semibold text-slate-900 dark:text-white",
								children: "Penilaian Keseimbangan Hidup"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InfoTooltip, {
								label: "Cara Membaca Kesenjangan Prioritas",
								explanation: "Semakin penting suatu aspek tetapi kepuasannya rendah, semakin tinggi skor Kesenjangan Prioritasnya. Ini hanya panduan refleksi — Anda tidak harus membagi waktu sama rata di semua bidang."
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500 dark:text-slate-400 mt-0.5",
							children: "Geser nilai kepentingan (1–5), kepuasan (1–5), dan jam per minggu. Perubahan langsung tersimpan otomatis."
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-left sm:text-right shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500",
								children: "Skor Keseimbangan"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-2xl font-bold font-mono tabular-nums text-teal-600 dark:text-teal-400",
								children: lifeBalance.lifeBalanceScore !== null ? `${lifeBalance.lifeBalanceScore}%` : "—"
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-1 md:grid-cols-2 gap-4",
						children: state.divisions.map((div) => {
							const existing = state.balanceAssessments.find((a) => a.divisionId === div.id && a.period === state.activePeriod);
							const importance = existing?.importance ?? 3;
							const satisfaction = existing?.satisfaction ?? 3;
							const hoursPerWeek = existing?.hoursPerWeek ?? 0;
							const gap = calculatePriorityGap(importance, satisfaction);
							const cls = classifyPriorityGap(gap);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 space-y-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start justify-between gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "text-sm font-semibold text-slate-900 dark:text-white",
										children: div.name
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs text-slate-500 mt-0.5",
										children: [
											"Kesenjangan:",
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono font-semibold text-slate-900 dark:text-white",
												children: gap
											}),
											" ",
											"·",
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `font-medium ${cls.category === "high_priority" ? "text-rose-600 dark:text-rose-400" : cls.category === "needs_attention" ? "text-amber-600 dark:text-amber-400" : "text-emerald-600 dark:text-emerald-400"}`,
												children: cls.label
											})
										]
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1.5 shrink-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "number",
											inputMode: "numeric",
											min: 0,
											max: 168,
											"aria-label": `Jam per minggu untuk ${div.name}`,
											value: hoursPerWeek,
											onChange: (e) => {
												upsertBalanceAssessment(div.id, {
													importance,
													satisfaction,
													hoursPerWeek: Math.max(0, Number(e.target.value) || 0),
													notes: existing?.notes || ""
												});
												flashAutosave();
											},
											className: "w-16 min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 text-xs font-mono text-right text-slate-900 dark:text-white"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-xs text-slate-500",
											children: "jam/mgg"
										})]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex justify-between text-xs text-slate-500 mb-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Seberapa penting" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-mono font-semibold text-slate-900 dark:text-white",
											children: [importance, "/5"]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "range",
										min: 1,
										max: 5,
										value: importance,
										onChange: (e) => {
											upsertBalanceAssessment(div.id, {
												importance: Number(e.target.value),
												satisfaction,
												hoursPerWeek,
												notes: existing?.notes || ""
											});
											flashAutosave();
										},
										className: "w-full accent-teal-600 cursor-pointer"
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex justify-between text-xs text-slate-500 mb-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Kepuasan saat ini" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-mono font-semibold text-sky-600 dark:text-sky-400",
											children: [satisfaction, "/5"]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "range",
										min: 1,
										max: 5,
										value: satisfaction,
										onChange: (e) => {
											upsertBalanceAssessment(div.id, {
												importance,
												satisfaction: Number(e.target.value),
												hoursPerWeek,
												notes: existing?.notes || ""
											});
											flashAutosave();
										},
										className: "w-full accent-sky-500 cursor-pointer"
									})] })]
								})]
							}, div.id);
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 lg:grid-cols-2 gap-5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-sm font-semibold text-slate-900 dark:text-white",
									children: "Peta Keseimbangan 7 Aspek Hidup"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500 mt-0.5 mb-3",
									children: "Bentuk yang melebar merata menandakan skor kinerja dan kepuasan yang saling mendukung."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "h-64 w-full",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, {
										width: "100%",
										height: "100%",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(RadarChart, {
											data: radarData,
											outerRadius: "70%",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PolarGrid, {
													stroke: "#334155",
													strokeOpacity: .3
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PolarAngleAxis, {
													dataKey: "aspek",
													tick: {
														fill: "#94A3B8",
														fontSize: 11
													}
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PolarRadiusAxis, {
													domain: [0, 100],
													tick: {
														fill: "#64748B",
														fontSize: 10
													}
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radar, {
													name: "Skor Aspek",
													dataKey: "skor",
													stroke: "#0D9488",
													fill: "#0D9488",
													fillOpacity: .22,
													strokeWidth: 2
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Radar, {
													name: "Kepuasan (×20)",
													dataKey: "kepuasan",
													stroke: "#0284C7",
													fill: "#0284C7",
													fillOpacity: .14,
													strokeWidth: 2
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, { contentStyle: {
													backgroundColor: "#0F172A",
													borderColor: "#1E293B",
													borderRadius: "0.75rem",
													fontSize: "12px",
													color: "#F8FAFC"
												} })
											]
										})
									})
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
									className: "text-sm font-semibold text-slate-900 dark:text-white",
									children: [
										"Pembagian Waktu Mingguan (",
										lifeBalance.totalTrackedHours,
										" jam/minggu)"
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500 mt-0.5 mb-3",
									children: "Cek apakah waktu Anda sudah mengalir ke hal-hal yang paling penting bagi hidup Anda."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "h-64 w-full",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, {
										width: "100%",
										height: "100%",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(BarChart, {
											data: radarData,
											margin: {
												top: 6,
												right: 10,
												left: -18,
												bottom: 4
											},
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CartesianGrid, {
													strokeDasharray: "3 3",
													stroke: "#334155",
													strokeOpacity: .2
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
													dataKey: "aspek",
													tick: {
														fill: "#94A3B8",
														fontSize: 11
													}
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, { tick: {
													fill: "#94A3B8",
													fontSize: 11
												} }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, { contentStyle: {
													backgroundColor: "#0F172A",
													borderColor: "#1E293B",
													borderRadius: "0.75rem",
													fontSize: "12px",
													color: "#F8FAFC"
												} }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bar, {
													dataKey: "jam",
													name: "Jam / Minggu",
													fill: "#0D9488",
													radius: [
														6,
														6,
														0,
														0
													]
												})
											]
										})
									})
								})
							]
						})]
					})
				]
			}),
			subTab === "indikator" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-semibold text-slate-900 dark:text-white",
								children: "Indikator 7 Aspek Kehidupan"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InfoTooltip, {
								label: "Cara Kerja Indikator & Bobot",
								explanation: "Setiap aspek memiliki bobot prioritas (total 100%). Jika sebuah indikator belum diisi, statusnya 'Belum Diisi' dan tidak mengurangi skor Anda menjadi nol."
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-slate-500 dark:text-slate-400 mt-0.5",
							children: [
								"Skor Kondisi Kehidupan:",
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
									className: "font-mono text-teal-600 dark:text-teal-400",
									children: kpiEvaluation.overallScore !== null ? `${kpiEvaluation.overallScore}%` : "Belum dinilai"
								}),
								" ",
								"· Kelengkapan Data:",
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
									className: "font-mono",
									children: [kpiEvaluation.dataCoveragePercent, "%"]
								}),
								" · Total Bobot: ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
									className: "font-mono",
									children: [kpiEvaluation.divisionWeightValidation.total, "%"]
								})
							]
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => {
								const map = {};
								for (const d of state.divisions) map[d.id] = d.weight;
								setWeightDraft(map);
								setEditingWeights((v) => !v);
							},
							className: "min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "w-4 h-4" }), "Atur Bobot 7 Aspek"]
						})]
					}), editingWeights && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500",
								children: "Sesuaikan besar bobot setiap aspek sesuai fase hidup Anda saat ini. Jumlah seluruh bobot harus tepat 100%."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3",
								children: state.divisions.map((d) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2 text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "text-slate-700 dark:text-slate-300 truncate",
										children: d.shortName
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "number",
											min: 0,
											max: 100,
											value: weightDraft[d.id] ?? d.weight,
											onChange: (e) => setWeightDraft((prev) => ({
												...prev,
												[d.id]: Number(e.target.value)
											})),
											className: "w-16 min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2 py-1 text-right font-mono text-slate-900 dark:text-white"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-slate-400",
											children: "%"
										})]
									})]
								}, d.id))
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-3 pt-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: `text-xs font-mono font-semibold ${Math.abs(weightDraftTotal - 100) < .01 ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`,
									children: [
										"Total Bobot: ",
										weightDraftTotal,
										"%",
										" ",
										Math.abs(weightDraftTotal - 100) < .01 ? "(Siap disimpan)" : "(Harus tepat 100%)"
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setEditingWeights(false),
										className: "min-h-[40px] px-3 py-1.5 text-xs text-slate-500 cursor-pointer",
										children: "Batal"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: Math.abs(weightDraftTotal - 100) >= .01,
										onClick: handleSaveDivisionWeights,
										className: "min-h-[40px] px-4 py-1.5 rounded-xl bg-teal-600 disabled:opacity-40 text-white text-xs font-medium cursor-pointer",
										children: "Simpan Bobot"
									})]
								})]
							})
						]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-3",
					children: kpiEvaluation.divisions.map((div) => {
						const isOpen = expandedDiv === div.divisionId;
						const rawIndicators = state.kpis.filter((k) => k.divisionId === div.divisionId && k.period === state.activePeriod);
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 overflow-hidden",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setExpandedDiv(div.divisionId),
								className: "w-full min-h-[64px] px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-sm font-semibold text-slate-900 dark:text-white",
									children: div.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-slate-500 dark:text-slate-400 mt-0.5",
									children: [
										"Bobot ",
										div.weight,
										"% · ",
										div.measuredCount,
										"/",
										div.totalCount,
										" indikator terisi"
									]
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-3 shrink-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white",
										children: div.score !== null ? `${div.score}%` : "Belum diisi"
									}), isOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "w-4 h-4 text-slate-400" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "w-4 h-4 text-slate-400" })]
								})]
							}), isOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "px-5 pb-5 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-4",
								children: [
									!div.indicatorWeightValid && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs text-rose-600 dark:text-rose-400",
										children: [
											"Total bobot indikator di aspek ini sekarang ",
											div.indicatorWeightTotal,
											"%. Sesuaikan agar jumlahnya 100%."
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "divide-y divide-slate-100 dark:divide-slate-800/80",
										children: rawIndicators.map((ind) => {
											const evalItem = div.indicators.find((e) => e.indicatorId === ind.id);
											return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "py-3.5 grid grid-cols-1 lg:grid-cols-12 gap-3 items-center",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "lg:col-span-4",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "text-sm font-medium text-slate-900 dark:text-white",
															children: ind.name
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
															className: "text-xs text-slate-500",
															children: ["Satuan: ", ind.unit]
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "grid grid-cols-3 lg:col-span-6 gap-2.5",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																className: "block text-[11px] text-slate-400 mb-1",
																children: "Target"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "number",
																min: .1,
																step: "any",
																value: ind.target,
																onChange: (e) => {
																	upsertKpiIndicator({
																		...ind,
																		target: Math.max(.1, Number(e.target.value) || .1)
																	});
																	flashAutosave();
																},
																className: "w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
															})] }),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																className: "block text-[11px] text-slate-400 mb-1",
																children: "Hasil Saat Ini"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "number",
																step: "any",
																placeholder: "Belum diisi",
																value: ind.actual === null ? "" : ind.actual,
																onChange: (e) => {
																	const raw = e.target.value;
																	upsertKpiIndicator({
																		...ind,
																		actual: raw === "" ? null : Math.max(0, Number(raw))
																	});
																	flashAutosave();
																},
																className: "w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
															})] }),
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
																className: "block text-[11px] text-slate-400 mb-1",
																children: "Bobot (%)"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
																type: "number",
																min: 0,
																max: 100,
																value: ind.weight,
																onChange: (e) => {
																	upsertKpiIndicator({
																		...ind,
																		weight: Math.min(100, Math.max(0, Number(e.target.value) || 0))
																	});
																	flashAutosave();
																},
																className: "w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
															})] })
														]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "lg:col-span-2 flex items-center justify-between lg:justify-end gap-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: `text-sm font-mono font-semibold tabular-nums ${evalItem?.score === null ? "text-slate-400" : "text-teal-600 dark:text-teal-400"}`,
															children: evalItem?.score !== null && evalItem?.score !== void 0 ? `${evalItem.score}%` : "Belum diisi"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															onClick: () => setConfirmAction({
																title: "Hapus indikator?",
																description: `Indikator "${ind.name}" akan dihapus dari periode ini.`,
																confirmLabel: "Ya, Hapus",
																onConfirm: () => {
																	deleteKpiIndicator(ind.id);
																	setConfirmAction(null);
																}
															}),
															"aria-label": `Hapus indikator ${ind.name}`,
															className: "min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer",
															children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-4 h-4" })
														})]
													})
												]
											}, ind.id);
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-6 gap-2.5 items-end",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "sm:col-span-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
													className: "block text-xs text-slate-500 mb-1",
													children: "Tambah Indikator Baru"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													type: "text",
													value: newIndName,
													onChange: (e) => setNewIndName(e.target.value),
													placeholder: "Contoh: Olahraga rutin",
													className: "w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-white"
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs text-slate-500 mb-1",
												children: "Target"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "number",
												value: newIndTarget,
												onChange: (e) => setNewIndTarget(Number(e.target.value)),
												className: "w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs text-slate-500 mb-1",
												children: "Satuan"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: newIndUnit,
												onChange: (e) => setNewIndUnit(e.target.value),
												className: "w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
												className: "block text-xs text-slate-500 mb-1",
												children: "Bobot %"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "number",
												value: newIndWeight,
												onChange: (e) => setNewIndWeight(Number(e.target.value)),
												className: "w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
											})] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => handleAddIndicator(div.divisionId),
												className: "min-h-[42px] px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium cursor-pointer",
												children: "+ Tambah"
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "inline-flex items-center gap-2 text-xs text-slate-500 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked: newIndOver,
											onChange: (e) => setNewIndOver(e.target.checked),
											className: "accent-teal-600"
										}), "Izinkan hasil melampaui 100% untuk indikator baru"]
									})
								]
							})]
						}, div.divisionId);
					})
				})]
			}),
			subTab === "rekap" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
								className: "text-base font-semibold text-slate-900 dark:text-white",
								children: [
									"Peringatan Dini (",
									activeAlertsCount,
									" aktif)"
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InfoTooltip, {
								label: "Peringatan Dini",
								explanation: "Sinyal otomatis saat pola data menunjukkan potensi kelelahan, penurunan kesehatan, atau tekanan keuangan. Sifatnya sebagai pengingat ramah untuk bahan refleksi."
							})]
						}), alerts.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-6 flex items-center gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-6 h-6 text-emerald-500 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-semibold text-slate-900 dark:text-white",
								children: "Tidak ada peringatan dini bulan ini"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 mt-0.5",
								children: "Semua pola data yang tercatat masih berada dalam kondisi wajar."
							})] })]
						}) : alerts.map((alert) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `rounded-2xl border p-5 space-y-3 transition-opacity ${alert.status === "dismissed" ? "opacity-55 border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40" : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col sm:flex-row sm:items-start justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2 text-xs",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: `w-4 h-4 ${alert.severity === "high" ? "text-rose-500" : "text-amber-500"}` }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `font-semibold ${alert.severity === "high" ? "text-rose-600 dark:text-rose-400" : "text-amber-600 dark:text-amber-400"}`,
											children: alert.severity === "high" ? "Perlu Perhatian Segera" : "Pengingat"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-slate-400",
											children: "·"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-slate-500",
											children: alert.divisionId ? DIVISION_META[alert.divisionId]?.shortName : "Umum"
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "mt-1 text-base font-semibold text-slate-900 dark:text-white",
									children: alert.condition
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2 shrink-0",
									children: [alert.status !== "acknowledged" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setAlertStatus(alert.id, "acknowledged"),
										className: "min-h-[40px] inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5" }), " Dipahami"]
									}), alert.status !== "dismissed" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setAlertStatus(alert.id, "dismissed"),
										className: "min-h-[40px] inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(EyeOff, { className: "w-3.5 h-3.5" }), " Tutup"]
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setAlertStatus(alert.id, "active"),
										className: "min-h-[40px] inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs text-teal-600 cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-3.5 h-3.5" }), " Aktifkan"]
									})]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-2 border-t border-slate-100 dark:border-slate-800",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-semibold text-slate-700 dark:text-slate-300",
									children: "Data Pendukung"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed",
									children: alert.supportingData
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-semibold text-teal-700 dark:text-teal-400",
									children: "Saran Langkah Berikutnya"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-slate-700 dark:text-slate-200 mt-0.5 leading-relaxed",
									children: alert.recommendedNextAction
								})] })]
							})]
						}, alert.id))]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 space-y-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
									className: "text-base font-semibold text-slate-900 dark:text-white",
									children: [
										"Simpan Rekap Bulanan (",
										formatPeriodLabel(state.activePeriod),
										")"
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InfoTooltip, {
									label: "Rekap Bulanan Terkunci",
									explanation: "Mengunci ringkasan skor dan keuangan di akhir bulan agar riwayat masa lalu tetap akurat dan tidak berubah oleh input bulan berikutnya."
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 dark:text-slate-400 mt-0.5",
								children: "Simpan catatan akhir bulan sebagai arsip permanen. Anda juga dapat mengunduh seluruh data kapan saja."
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2 shrink-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => triggerDownload(`lifora-${state.activePeriod}.csv`, exportSnapshotsAndTransactionsToCSV(state), "text/csv;charset=utf-8;"),
									className: "min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileSpreadsheet, { className: "w-3.5 h-3.5" }), " CSV"]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => triggerDownload(`lifora-${state.activePeriod}.json`, exportLifeDataToJSON(state), "application/json"),
									className: "min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "w-3.5 h-3.5" }), " JSON"]
								})]
							})]
						}), currentPeriodLocked ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-4 h-4 shrink-0" }),
								"Rekap ",
								formatPeriodLabel(state.activePeriod),
								" sudah tersimpan permanen."
							]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col sm:flex-row gap-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: snapNote,
								onChange: (e) => setSnapNote(e.target.value),
								placeholder: "Catatan singkat penutup bulan ini (opsional)...",
								className: "flex-1 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: handleRequestLockSnapshot,
								className: "min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium whitespace-nowrap cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-4 h-4" }), " Kunci Rekap Bulan Ini"]
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-3 mb-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-sm font-semibold text-slate-900 dark:text-white",
								children: "Tren Rekap dari Waktu ke Waktu"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 mt-0.5",
								children: "Perbandingan Skor Kondisi Kehidupan, Keseimbangan, dan Kekayaan Bersih (juta Rp)."
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800",
								children: [
									{
										id: "monthly",
										label: "Bulanan"
									},
									{
										id: "quarterly",
										label: "Kuartalan"
									},
									{
										id: "annual",
										label: "Tahunan"
									}
								].map((g) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setHistoryGranularity(g.id),
									className: `min-h-[36px] px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${historyGranularity === g.id ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs" : "text-slate-500"}`,
									children: g.label
								}, g.id))
							})]
						}), historySeries.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyStateCard, {
							title: "Belum ada arsip rekap bulanan",
							description: "Kunci rekap bulanan pertama Anda di atas untuk mulai membangun riwayat perkembangan jangka panjang."
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "h-64 w-full",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, {
								width: "100%",
								height: "100%",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(LineChart, {
									data: historySeries,
									margin: {
										top: 5,
										right: 12,
										left: -14,
										bottom: 5
									},
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CartesianGrid, {
											strokeDasharray: "3 3",
											stroke: "#334155",
											strokeOpacity: .2
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
											dataKey: "label",
											tick: {
												fill: "#94A3B8",
												fontSize: 11
											}
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, {
											yAxisId: "left",
											domain: [0, 100],
											tick: {
												fill: "#94A3B8",
												fontSize: 11
											}
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, {
											yAxisId: "right",
											orientation: "right",
											tick: {
												fill: "#94A3B8",
												fontSize: 11
											}
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, { contentStyle: {
											backgroundColor: "#0F172A",
											borderColor: "#1E293B",
											borderRadius: "0.75rem",
											fontSize: "12px",
											color: "#F8FAFC"
										} }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Legend, { wrapperStyle: { fontSize: "11px" } }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Line, {
											yAxisId: "left",
											type: "monotone",
											dataKey: "kondisi",
											name: "Kondisi Hidup (%)",
											stroke: "#0D9488",
											strokeWidth: 2,
											connectNulls: true
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Line, {
											yAxisId: "left",
											type: "monotone",
											dataKey: "keseimbangan",
											name: "Keseimbangan (%)",
											stroke: "#0284C7",
											strokeWidth: 2,
											connectNulls: true
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Line, {
											yAxisId: "right",
											type: "monotone",
											dataKey: "netWorthJt",
											name: "Aset Bersih (Juta Rp)",
											stroke: "#D97706",
											strokeWidth: 2
										})
									]
								})
							})
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
								className: "text-sm font-semibold text-slate-900 dark:text-white",
								children: [
									"Arsip Rekap Bulanan (",
									state.snapshots.length,
									")"
								]
							}),
							state.snapshots.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500",
								children: "Belum ada rekap yang dikunci."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "divide-y divide-slate-100 dark:divide-slate-800/80",
								children: [...state.snapshots].reverse().map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-sm font-semibold text-slate-900 dark:text-white",
											children: [formatPeriodLabel(s.period), s.correctionCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "ml-2 text-xs font-normal text-amber-600 dark:text-amber-400",
												children: [
													"· Dikoreksi ",
													s.correctionCount,
													"x"
												]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums",
											children: [
												"Kondisi ",
												s.overallKpiScore !== null ? `${s.overallKpiScore}%` : "—",
												" · Keseimbangan ",
												s.lifeBalanceScore !== null ? `${s.lifeBalanceScore}%` : "—",
												" · Aset Bersih ",
												formatIDR(s.netWorth, true),
												" · Data ",
												s.dataCoveragePercent,
												"%"
											]
										}),
										s.summaryNote && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-xs text-slate-600 dark:text-slate-300 mt-1",
											children: [
												"\"",
												s.summaryNote,
												"\""
											]
										})
									] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => {
											setCorrectingPeriod(s.period);
											setCorrField("summaryNote");
											setCorrValue(s.summaryNote || "");
											setCorrReason("");
										},
										className: "self-start sm:self-center min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-teal-600 dark:text-teal-400 cursor-pointer shrink-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PenLine, { className: "w-3.5 h-3.5" }), " Koreksi Beraudit"]
									})]
								}, s.period))
							}),
							correctingPeriod && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
								onSubmit: handleCorrectionSubmit,
								className: "pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs font-semibold text-amber-600 dark:text-amber-400",
										children: [
											"Koreksi Rekap ",
											formatPeriodLabel(correctingPeriod),
											" (Tercatat di Riwayat Audit)"
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "grid grid-cols-1 sm:grid-cols-3 gap-3",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
												value: corrField,
												onChange: (e) => setCorrField(e.target.value),
												className: "min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "summaryNote",
														children: "Catatan Ringkasan"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "netWorth",
														children: "Kekayaan Bersih (Rp)"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "totalIncome",
														children: "Total Pemasukan (Rp)"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "totalExpenses",
														children: "Total Pengeluaran (Rp)"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "overallKpiScore",
														children: "Skor Kondisi Kehidupan (%)"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
														value: "lifeBalanceScore",
														children: "Skor Keseimbangan (%)"
													})
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: corrField === "summaryNote" ? "text" : "number",
												step: "any",
												value: corrValue,
												onChange: (e) => setCorrValue(e.target.value),
												placeholder: "Nilai baru...",
												className: "min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												value: corrReason,
												onChange: (e) => setCorrReason(e.target.value),
												placeholder: "Alasan koreksi (min. 5 huruf)...",
												className: "min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-white"
											})
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex justify-end gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setCorrectingPeriod(null),
											className: "min-h-[40px] px-3 py-1.5 text-xs text-slate-500 cursor-pointer",
											children: "Batal"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "submit",
											className: "min-h-[40px] px-4 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-medium cursor-pointer",
											children: "Simpan Koreksi"
										})]
									})
								]
							})
						]
					}),
					state.auditRecords.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
							className: "text-sm font-semibold text-slate-900 dark:text-white mb-3",
							children: [
								"Catatan Perubahan Rekap (",
								state.auditRecords.length,
								")"
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "divide-y divide-slate-100 dark:divide-slate-800/80 text-xs",
							children: state.auditRecords.map((rec) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "py-2.5 space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "font-medium text-slate-900 dark:text-white",
									children: [
										formatPeriodLabel(rec.snapshotId),
										" · ",
										rec.fieldPath,
										":",
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-slate-500",
											children: rec.oldValue
										}),
										" →",
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-teal-600 dark:text-teal-400",
											children: rec.newValue
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-slate-500",
									children: [
										"Alasan: ",
										rec.reason,
										" · ",
										new Date(rec.createdAt).toLocaleString("id-ID")
									]
								})]
							}, rec.id))
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConfirmDialog, {
				open: Boolean(confirmAction),
				title: confirmAction?.title || "",
				description: confirmAction?.description || "",
				confirmLabel: confirmAction?.confirmLabel || "Lanjutkan",
				tone: confirmAction?.tone || "danger",
				onConfirm: () => confirmAction?.onConfirm(),
				onCancel: () => setConfirmAction(null)
			})
		]
	});
};
export { ProgressView };
