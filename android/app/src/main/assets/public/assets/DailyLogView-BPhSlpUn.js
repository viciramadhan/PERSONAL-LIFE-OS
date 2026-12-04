import { r as __toESM } from "./rolldown-runtime-nwr4M8im.js";
import { y as require_react } from "./vendor-charts-B_4TAGP5.js";
import { C as Plus, W as Circle, Y as CircleCheck, b as Search, et as Camera, p as Star, t as Zap, u as Trash2 } from "./vendor-icons-CCO6YeFA.js";
import { a as ConfirmDialog, b as DIVISION_META, c as formatPeriodLabel, d as require_jsx_runtime, l as getTodayInPeriod, o as EmptyStateCard, s as InfoTooltip, u as useLifeOS, x as QUICK_LOG_TEMPLATES } from "./index-C2a1xyw2.js";
// src/views/DailyLogView.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var DailyLogView = ({ initialSubTab, onOpenQuickInput }) => {
	const { state, addDailyLog, deleteDailyLog, upsertAction, deleteAction, showToast } = useLifeOS();
	const [subTab, setSubTab] = (0, import_react.useState)(initialSubTab === "tindakan" || initialSubTab === "actions" ? "tindakan" : "catatan");
	(0, import_react.useEffect)(() => {
		if (initialSubTab === "tindakan" || initialSubTab === "actions") setSubTab("tindakan");
		else if (initialSubTab === "catatan" || initialSubTab === "log") setSubTab("catatan");
	}, [initialSubTab]);
	const [logSearch, setLogSearch] = (0, import_react.useState)("");
	const [logDivFilter, setLogDivFilter] = (0, import_react.useState)("all");
	const [logScope, setLogScope] = (0, import_react.useState)("monthly");
	const [detailFormOpen, setDetailFormOpen] = (0, import_react.useState)(false);
	const [logDate, setLogDate] = (0, import_react.useState)(() => getTodayInPeriod(state.activePeriod));
	const [logTime, setLogTime] = (0, import_react.useState)("08:00");
	const [logDivision, setLogDivision] = (0, import_react.useState)("health");
	const [logCategory, setLogCategory] = (0, import_react.useState)("Aktivitas Fisik");
	const [logTitle, setLogTitle] = (0, import_react.useState)("");
	const [logNum, setLogNum] = (0, import_react.useState)("");
	const [logUnit, setLogUnit] = (0, import_react.useState)("menit");
	const [logMood, setLogMood] = (0, import_react.useState)(4);
	const [logSat, setLogSat] = (0, import_react.useState)(4);
	const [logNotes, setLogNotes] = (0, import_react.useState)("");
	const [logPhoto, setLogPhoto] = (0, import_react.useState)(void 0);
	const [actionFormOpen, setActionFormOpen] = (0, import_react.useState)(false);
	const [actionTitle, setActionTitle] = (0, import_react.useState)("");
	const [actionHorizon, setActionHorizon] = (0, import_react.useState)("weekly");
	const [actionDivision, setActionDivision] = (0, import_react.useState)("health");
	const [actionGoalId, setActionGoalId] = (0, import_react.useState)("");
	const [actionKpiId, setActionKpiId] = (0, import_react.useState)("");
	const [actionDeadline, setActionDeadline] = (0, import_react.useState)(() => getTodayInPeriod(state.activePeriod));
	const [actionTopPrio, setActionTopPrio] = (0, import_react.useState)(false);
	const [actionFilter, setActionFilter] = (0, import_react.useState)("all");
	const [actionSearch, setActionSearch] = (0, import_react.useState)("");
	const [pendingDelete, setPendingDelete] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		setLogDate(getTodayInPeriod(state.activePeriod));
	}, [state.activePeriod]);
	const filteredLogs = (0, import_react.useMemo)(() => {
		let base = state.dailyLogs;
		if (logScope === "daily") base = base.filter((l) => l.date === logDate);
		else if (logScope === "weekly") base = base.slice(0, 14);
		else base = base.filter((l) => l.date.startsWith(state.activePeriod));
		if (logDivFilter !== "all") base = base.filter((l) => l.divisionId === logDivFilter);
		if (logSearch.trim()) {
			const q = logSearch.trim().toLowerCase();
			base = base.filter((l) => l.title.toLowerCase().includes(q) || l.category.toLowerCase().includes(q) || l.notes.toLowerCase().includes(q));
		}
		return base;
	}, [
		logDate,
		logDivFilter,
		logScope,
		logSearch,
		state.activePeriod,
		state.dailyLogs
	]);
	const avgMood = (0, import_react.useMemo)(() => {
		if (filteredLogs.length === 0) return null;
		return Math.round(filteredLogs.reduce((a, l) => a + l.mood, 0) / filteredLogs.length * 10) / 10;
	}, [filteredLogs]);
	const avgSat = (0, import_react.useMemo)(() => {
		if (filteredLogs.length === 0) return null;
		return Math.round(filteredLogs.reduce((a, l) => a + l.satisfaction, 0) / filteredLogs.length * 10) / 10;
	}, [filteredLogs]);
	const activeTopPriorityCount = (0, import_react.useMemo)(() => state.actions.filter((a) => a.isTopPriority && a.status !== "done").length, [state.actions]);
	const filteredActions = (0, import_react.useMemo)(() => {
		let list = state.actions;
		if (actionFilter !== "all") list = list.filter((a) => a.horizon === actionFilter);
		if (actionSearch.trim()) {
			const q = actionSearch.trim().toLowerCase();
			list = list.filter((a) => a.title.toLowerCase().includes(q) || a.notes.toLowerCase().includes(q));
		}
		return list;
	}, [
		actionFilter,
		actionSearch,
		state.actions
	]);
	const handlePhotoUpload = (e) => {
		const file = e.target.files?.[0];
		if (!file) return;
		const reader = new FileReader();
		reader.onload = () => {
			const img = new Image();
			img.onload = () => {
				const canvas = document.createElement("canvas");
				const ratio = Math.min(1, 320 / Math.max(img.width, img.height));
				canvas.width = Math.round(img.width * ratio);
				canvas.height = Math.round(img.height * ratio);
				const ctx = canvas.getContext("2d");
				if (ctx) {
					ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
					setLogPhoto(canvas.toDataURL("image/jpeg", .72));
				}
			};
			img.src = String(reader.result);
		};
		reader.readAsDataURL(file);
	};
	const handleTemplateTap = (tpl) => {
		addDailyLog({
			date: getTodayInPeriod(state.activePeriod),
			time: (/* @__PURE__ */ new Date()).toTimeString().slice(0, 5),
			divisionId: tpl.divisionId,
			category: tpl.category,
			title: tpl.title,
			numericValue: tpl.numericValue,
			unit: tpl.unit,
			mood: tpl.mood,
			satisfaction: tpl.satisfaction,
			notes: ""
		});
	};
	const handleDetailedLogSubmit = (e) => {
		e.preventDefault();
		if (!logTitle.trim()) {
			showToast("error", "Tuliskan dulu nama aktivitas yang ingin dicatat.");
			return;
		}
		addDailyLog({
			date: logDate,
			time: logTime,
			divisionId: logDivision,
			category: logCategory.trim() || "Aktivitas",
			title: logTitle.trim(),
			numericValue: logNum === "" ? null : Number(logNum),
			unit: logNum === "" ? void 0 : logUnit.trim() || "unit",
			mood: logMood,
			satisfaction: logSat,
			notes: logNotes.trim(),
			photoThumbnail: logPhoto
		});
		setLogTitle("");
		setLogNum("");
		setLogNotes("");
		setLogPhoto(void 0);
		setDetailFormOpen(false);
	};
	const handleCreateAction = (e) => {
		e.preventDefault();
		if (!actionTitle.trim()) {
			showToast("error", "Tuliskan rencana tindakan terlebih dahulu.");
			return;
		}
		const res = upsertAction({
			id: `act-${Date.now()}`,
			userId: state.profile.userId,
			title: actionTitle.trim(),
			horizon: actionHorizon,
			divisionId: actionDivision,
			goalId: actionGoalId || void 0,
			kpiId: actionKpiId || void 0,
			deadline: actionDeadline,
			isTopPriority: actionTopPrio,
			status: "todo",
			notes: "",
			createdAt: (/* @__PURE__ */ new Date()).toISOString(),
			updatedAt: (/* @__PURE__ */ new Date()).toISOString()
		});
		if (!res.ok) {
			showToast("error", res.error || "Gagal menambahkan tindakan.");
			return;
		}
		setActionTitle("");
		setActionTopPrio(false);
		setActionFormOpen(false);
		showToast("success", "Tindakan baru ditambahkan ke daftar.");
	};
	const handleConfirmDelete = () => {
		if (!pendingDelete) return;
		if (pendingDelete.kind === "log") {
			deleteDailyLog(pendingDelete.id);
			showToast("info", "Catatan aktivitas dihapus.");
		} else {
			deleteAction(pendingDelete.id);
			showToast("info", "Tindakan dihapus dari daftar.");
		}
		setPendingDelete(null);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-end justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs font-medium text-teal-600 dark:text-teal-400",
						children: ["Aktivitas · ", formatPeriodLabel(state.activePeriod)]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white",
						children: "Catatan Harian & Daftar Tindakan"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-sm text-slate-500 dark:text-slate-400",
						children: "Catat kegiatan penting dalam hitungan detik dan jaga fokus pada maksimal 3 prioritas utama."
					})
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 w-full sm:w-auto",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setSubTab("catatan"),
						className: `flex-1 sm:flex-none min-h-[42px] px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${subTab === "catatan" ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs" : "text-slate-600 dark:text-slate-400"}`,
						children: "Catatan Harian"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setSubTab("tindakan"),
						className: `flex-1 sm:flex-none min-h-[42px] px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${subTab === "tindakan" ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs" : "text-slate-600 dark:text-slate-400"}`,
						children: [
							"Daftar Tindakan (",
							state.actions.filter((a) => a.status !== "done").length,
							")"
						]
					})]
				})]
			}),
			subTab === "catatan" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 space-y-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Zap, { className: "w-4 h-4 text-teal-600 dark:text-teal-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-sm font-semibold text-slate-900 dark:text-white",
									children: "Catat Cepat dalam 1 Ketukan"
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: onOpenQuickInput,
									className: "min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs sm:text-sm font-medium cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-4 h-4" }), "Catat Aktivitas"]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setDetailFormOpen((v) => !v),
									className: "min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer",
									children: detailFormOpen ? "Tutup Form Lengkap" : "Form Lengkap + Foto"
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5",
							children: QUICK_LOG_TEMPLATES.map((tpl) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => handleTemplateTap(tpl),
								className: "min-h-[56px] text-left rounded-xl border border-slate-200 dark:border-slate-800 hover:border-teal-500 bg-slate-50/70 dark:bg-slate-950/60 p-3 transition-colors cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-semibold text-slate-900 dark:text-white truncate",
									children: tpl.label
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate",
									children: [
										DIVISION_META[tpl.divisionId].shortName,
										" · ",
										tpl.numericValue,
										" ",
										tpl.unit
									]
								})]
							}, tpl.id))
						})]
					}),
					detailFormOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleDetailedLogSubmit,
						className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-semibold text-slate-900 dark:text-white",
								children: "Catatan Aktivitas Lengkap (Opsional)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 dark:text-slate-400 mt-0.5",
								children: "Gunakan jika ingin melampirkan angka capaian spesifik, jam, atau foto bukti."
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs text-slate-500 mb-1",
										children: "Tanggal"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "date",
										value: logDate,
										onChange: (e) => setLogDate(e.target.value),
										className: "w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs text-slate-500 mb-1",
										children: "Waktu"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "time",
										value: logTime,
										onChange: (e) => setLogTime(e.target.value),
										className: "w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs text-slate-500 mb-1",
										children: "Aspek Kehidupan"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
										value: logDivision,
										onChange: (e) => setLogDivision(e.target.value),
										className: "w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white",
										children: state.divisions.map((d) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: d.id,
											children: d.shortName
										}, d.id))
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs text-slate-500 mb-1",
										children: "Kategori"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: logCategory,
										onChange: (e) => setLogCategory(e.target.value),
										placeholder: "Contoh: Olahraga, Belajar",
										className: "w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
									})] })
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 md:grid-cols-3 gap-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "md:col-span-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-xs text-slate-500 mb-1",
											children: "Apa yang dilakukan?"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											value: logTitle,
											onChange: (e) => setLogTitle(e.target.value),
											placeholder: "Contoh: Lari pagi 5 km",
											className: "w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs text-slate-500 mb-1",
										children: "Capaian Angka (Opsional)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										step: "any",
										value: logNum,
										onChange: (e) => setLogNum(e.target.value),
										placeholder: "Contoh: 30",
										className: "w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs text-slate-500 mb-1",
										children: "Satuan"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: logUnit,
										onChange: (e) => setLogUnit(e.target.value),
										placeholder: "menit, jam, halaman",
										className: "w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
									})] })
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between text-xs text-slate-500 mb-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Suasana Hati" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono font-semibold text-slate-900 dark:text-white",
										children: [logMood, "/5"]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "range",
									min: 1,
									max: 5,
									value: logMood,
									onChange: (e) => setLogMood(Number(e.target.value)),
									className: "w-full accent-teal-600"
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between text-xs text-slate-500 mb-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Kepuasan" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono font-semibold text-slate-900 dark:text-white",
										children: [logSat, "/5"]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "range",
									min: 1,
									max: 5,
									value: logSat,
									onChange: (e) => setLogSat(Number(e.target.value)),
									className: "w-full accent-teal-600"
								})] })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs text-slate-500 mb-1",
								children: "Catatan Singkat (Opsional)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: logNotes,
								onChange: (e) => setLogNotes(e.target.value),
								placeholder: "Contoh: Merasa lebih fokus setelah olahraga pagi",
								className: "w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-3 pt-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-teal-500 cursor-pointer",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "w-4 h-4 text-teal-600" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: logPhoto ? "Foto Bukti Terpasang" : "Lampirkan Foto (Opsional)" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "file",
											accept: "image/*",
											onChange: handlePhotoUpload,
											className: "hidden"
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setDetailFormOpen(false),
										className: "min-h-[44px] px-4 py-2 rounded-xl text-sm text-slate-600 dark:text-slate-300 cursor-pointer",
										children: "Batal"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "submit",
										className: "min-h-[44px] px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium cursor-pointer",
										children: "Simpan Catatan"
									})]
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-3 gap-4 sm:gap-8",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-slate-500",
											children: "Total Catatan"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white",
											children: filteredLogs.length
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-slate-500",
											children: "Rata-rata Mood"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xl font-bold font-mono tabular-nums text-teal-600 dark:text-teal-400",
											children: avgMood !== null ? `${avgMood}/5` : "—"
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-slate-500",
											children: "Kepuasan"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white",
											children: avgSat !== null ? `${avgSat}/5` : "—"
										})] })
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 w-fit",
									children: [
										{
											id: "daily",
											label: "Hari Ini"
										},
										{
											id: "weekly",
											label: "Terbaru"
										},
										{
											id: "monthly",
											label: "Bulan Ini"
										}
									].map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setLogScope(s.id),
										className: `min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${logScope === s.id ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs" : "text-slate-500"}`,
										children: s.label
									}, s.id))
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col sm:flex-row gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative flex-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "search",
										value: logSearch,
										onChange: (e) => setLogSearch(e.target.value),
										placeholder: "Cari aktivitas atau catatan...",
										className: "w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-10 pr-3 py-2 text-sm text-slate-900 dark:text-white focus:border-teal-500 focus:outline-none"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									"aria-label": "Filter berdasarkan aspek hidup",
									value: logDivFilter,
									onChange: (e) => setLogDivFilter(e.target.value),
									className: "min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "all",
										children: "Semua Aspek Hidup"
									}), state.divisions.map((d) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: d.id,
										children: d.shortName
									}, d.id))]
								})]
							}),
							filteredLogs.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyStateCard, {
								title: "Belum ada catatan aktivitas di filter ini",
								description: "Gunakan tombol + Catat Aktivitas atau ketuk salah satu template cepat di atas untuk mencatat kegiatan Anda kurang dari 30 detik.",
								actionLabel: "Catat Aktivitas Sekarang",
								onAction: onOpenQuickInput
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "divide-y divide-slate-100 dark:divide-slate-800/80",
								children: filteredLogs.map((log) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "py-3.5 flex items-start justify-between gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-start gap-3 min-w-0",
										children: [log.photoThumbnail && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
											src: log.photoThumbnail,
											alt: log.title,
											referrerPolicy: "no-referrer",
											className: "w-12 h-12 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-sm font-semibold text-slate-900 dark:text-white",
													children: log.title
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-xs text-slate-500 dark:text-slate-400 mt-0.5",
													children: [
														log.date,
														" · ",
														log.time,
														" · ",
														DIVISION_META[log.divisionId]?.shortName,
														" ·",
														" ",
														log.category,
														log.numericValue !== null && log.numericValue !== void 0 ? ` · ${log.numericValue} ${log.unit || ""}` : ""
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-xs text-slate-500 dark:text-slate-400 mt-1",
													children: [
														"Kondisi ",
														log.mood,
														"/5 · Kepuasan ",
														log.satisfaction,
														"/5",
														log.notes ? ` — ${log.notes}` : ""
													]
												})
											]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setPendingDelete({
											kind: "log",
											id: log.id,
											label: log.title
										}),
										"aria-label": `Hapus catatan ${log.title}`,
										className: "min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-4 h-4" })
									})]
								}, log.id))
							})
						]
					})
				]
			}),
			subTab === "tindakan" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h2", {
								className: "text-base font-semibold text-slate-900 dark:text-white",
								children: [
									"Prioritas Utama Aktif: ",
									activeTopPriorityCount,
									" dari 3"
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InfoTooltip, {
								label: "Batas 3 Prioritas Utama",
								explanation: "Kami membatasi maksimal 3 prioritas utama aktif secara bersamaan agar Anda tetap fokus, tenang, dan tidak kewalahan."
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500 dark:text-slate-400 mt-0.5",
							children: "Ketuk lingkaran untuk menandai selesai, atau ketuk bintang untuk memilih prioritas utama."
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setActionFormOpen((v) => !v),
							className: "min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium whitespace-nowrap cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-4 h-4" }), actionFormOpen ? "Tutup Form" : "Tambah Tindakan"]
						})]
					}),
					actionFormOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
						onSubmit: handleCreateAction,
						className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 p-5 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-sm font-semibold text-slate-900 dark:text-white",
								children: "Rencana Tindakan Baru"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 md:grid-cols-3 gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "md:col-span-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs text-slate-500 mb-1",
										children: "Apa yang ingin diselesaikan?"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: actionTitle,
										onChange: (e) => setActionTitle(e.target.value),
										placeholder: "Contoh: Jadwalkan pemeriksaan kesehatan tahunan",
										className: "w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs text-slate-500 mb-1",
									children: "Tenggat Waktu"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "date",
									value: actionDeadline,
									onChange: (e) => setActionDeadline(e.target.value),
									className: "w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
								})] })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs text-slate-500 mb-1",
										children: "Rentang Waktu"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: actionHorizon,
										onChange: (e) => setActionHorizon(e.target.value),
										className: "w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "daily",
												children: "Tugas Harian"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "weekly",
												children: "Prioritas Mingguan"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "monthly",
												children: "Rencana Bulanan"
											})
										]
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs text-slate-500 mb-1",
										children: "Aspek Kehidupan"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
										value: actionDivision,
										onChange: (e) => setActionDivision(e.target.value),
										className: "w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white",
										children: state.divisions.map((d) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: d.id,
											children: d.shortName
										}, d.id))
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs text-slate-500 mb-1",
										children: "Hubungkan ke Target (Opsional)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: actionGoalId,
										onChange: (e) => setActionGoalId(e.target.value),
										className: "w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "",
											children: "Tidak dihubungkan"
										}), state.goals.map((g) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: g.id,
											children: g.title
										}, g.id))]
									})] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs text-slate-500 mb-1",
										children: "Hubungkan ke Indikator (Opsional)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: actionKpiId,
										onChange: (e) => setActionKpiId(e.target.value),
										className: "w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "",
											children: "Tidak dihubungkan"
										}), state.kpis.filter((k) => k.period === state.activePeriod).map((k) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: k.id,
											children: k.name
										}, k.id))]
									})] })
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-3 pt-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "inline-flex items-center gap-2.5 text-sm text-slate-700 dark:text-slate-200 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: actionTopPrio,
										onChange: (e) => setActionTopPrio(e.target.checked),
										className: "w-4 h-4 rounded accent-teal-600"
									}), "Jadikan Prioritas Utama (maks. 3 aktif)"]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setActionFormOpen(false),
										className: "min-h-[44px] px-4 py-2 rounded-xl text-sm text-slate-600 dark:text-slate-300 cursor-pointer",
										children: "Batal"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "submit",
										className: "min-h-[44px] px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium cursor-pointer",
										children: "Simpan Tindakan"
									})]
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 overflow-x-auto",
							children: [
								{
									id: "all",
									label: "Semua"
								},
								{
									id: "daily",
									label: "Harian"
								},
								{
									id: "weekly",
									label: "Mingguan"
								},
								{
									id: "monthly",
									label: "Bulanan"
								}
							].map((f) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setActionFilter(f.id),
								className: `min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${actionFilter === f.id ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs" : "text-slate-500"}`,
								children: f.label
							}, f.id))
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative sm:w-64",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "search",
								value: actionSearch,
								onChange: (e) => setActionSearch(e.target.value),
								placeholder: "Cari tindakan...",
								className: "w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-10 pr-3 py-2 text-sm text-slate-900 dark:text-white"
							})]
						})]
					}),
					filteredActions.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyStateCard, {
						title: "Belum ada daftar tindakan",
						description: "Tambahkan langkah sederhana yang bisa Anda selesaikan hari ini atau minggu ini agar target besar terasa nyata.",
						actionLabel: "Tambah Tindakan Pertama",
						onAction: () => setActionFormOpen(true)
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 divide-y divide-slate-100 dark:divide-slate-800/80",
						children: filteredActions.map((act) => {
							const nextStatus = act.status === "done" ? "todo" : "done";
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-4 flex items-start sm:items-center justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start gap-3 min-w-0 flex-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => {
											const res = upsertAction({
												...act,
												status: nextStatus
											});
											if (!res.ok) showToast("error", res.error || "Batas prioritas tercapai.");
											else showToast("success", nextStatus === "done" ? "Tindakan ditandai selesai." : "Tindakan dibuka kembali.");
										},
										"aria-label": `Ubah status ${act.title}`,
										className: "min-h-[44px] min-w-[44px] -m-2 flex items-center justify-center cursor-pointer shrink-0",
										children: act.status === "done" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-5 h-5 text-emerald-500" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Circle, { className: "w-5 h-5 text-slate-400 hover:text-teal-500" })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: `text-sm font-medium ${act.status === "done" ? "line-through text-slate-400" : "text-slate-900 dark:text-white"}`,
											children: act.title
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-xs text-slate-500 dark:text-slate-400 mt-0.5",
											children: [
												DIVISION_META[act.divisionId]?.shortName,
												" ·",
												" ",
												act.horizon === "daily" ? "Harian" : act.horizon === "weekly" ? "Mingguan" : "Bulanan",
												" ",
												"· Tenggat ",
												act.deadline,
												act.isTopPriority ? " · Prioritas Utama" : ""
											]
										})]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-1 shrink-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => {
											const res = upsertAction({
												...act,
												isTopPriority: !act.isTopPriority
											});
											if (!res.ok) showToast("error", res.error || "Maksimal 3 prioritas utama.");
										},
										"aria-label": "Tandai prioritas utama",
										className: `min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl cursor-pointer ${act.isTopPriority ? "text-amber-500 bg-amber-500/10" : "text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"}`,
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, { className: "w-4 h-4" })
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setPendingDelete({
											kind: "action",
											id: act.id,
											label: act.title
										}),
										"aria-label": `Hapus tindakan ${act.title}`,
										className: "min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-4 h-4" })
									})]
								})]
							}, act.id);
						})
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConfirmDialog, {
				open: Boolean(pendingDelete),
				title: pendingDelete?.kind === "log" ? "Hapus catatan aktivitas?" : "Hapus tindakan ini?",
				description: `"${pendingDelete?.label || ""}" akan dihapus dari catatan Anda. Tindakan ini tidak bisa dibatalkan.`,
				confirmLabel: "Ya, Hapus",
				onConfirm: handleConfirmDelete,
				onCancel: () => setPendingDelete(null)
			})
		]
	});
};
export { DailyLogView };
