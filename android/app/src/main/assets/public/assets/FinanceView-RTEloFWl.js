import { r as __toESM } from "./rolldown-runtime-nwr4M8im.js";
import { _ as ResponsiveContainer, a as YAxis, h as Tooltip, o as XAxis, r as BarChart, s as Bar, u as CartesianGrid, y as require_react } from "./vendor-charts-B_4TAGP5.js";
import { C as Plus, b as Search, c as TrendingUp, i as Wallet, l as TrendingDown, u as Trash2 } from "./vendor-icons-CCO6YeFA.js";
import { D as computeFinancialSummary, O as formatIDR, a as EmptyStateCard, c as getTodayInPeriod, i as ConfirmDialog, l as useLifeOS, o as InfoTooltip, u as require_jsx_runtime } from "./index-BlDw58Wm.js";
// src/views/FinanceView.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var FinanceView = ({ onOpenQuickFinance }) => {
	const { state, addTransaction, deleteTransaction, updateFinanceState, showToast } = useLifeOS();
	const [section, setSection] = (0, import_react.useState)("arus_kas");
	const [finScope, setFinScope] = (0, import_react.useState)("monthly");
	const [txType, setTxType] = (0, import_react.useState)("expense");
	const [txCategory, setTxCategory] = (0, import_react.useState)(state.financeState.customExpenseCategories[0] || "Kebutuhan Pokok");
	const [txAmount, setTxAmount] = (0, import_react.useState)("");
	const [txDate, setTxDate] = (0, import_react.useState)(() => getTodayInPeriod(state.activePeriod));
	const [txNotes, setTxNotes] = (0, import_react.useState)("");
	const [newCategoryName, setNewCategoryName] = (0, import_react.useState)("");
	const [txSearch, setTxSearch] = (0, import_react.useState)("");
	const [txTypeFilter, setTxTypeFilter] = (0, import_react.useState)("all");
	const [assetName, setAssetName] = (0, import_react.useState)("");
	const [assetValue, setAssetValue] = (0, import_react.useState)("");
	const [debtName, setDebtName] = (0, import_react.useState)("");
	const [debtBalance, setDebtBalance] = (0, import_react.useState)("");
	const [debtMonthly, setDebtMonthly] = (0, import_react.useState)("");
	const [fgName, setFgName] = (0, import_react.useState)("");
	const [fgTarget, setFgTarget] = (0, import_react.useState)("");
	const [fgCurrent, setFgCurrent] = (0, import_react.useState)("");
	const [savedHint, setSavedHint] = (0, import_react.useState)(false);
	const [pendingDelete, setPendingDelete] = (0, import_react.useState)(null);
	const financialSummary = (0, import_react.useMemo)(() => computeFinancialSummary(state.transactions, state.financeState, state.activePeriod, finScope), [
		state.transactions,
		state.financeState,
		state.activePeriod,
		finScope
	]);
	const availableCategories = txType === "income" ? state.financeState.customIncomeCategories : state.financeState.customExpenseCategories;
	const filteredTransactions = (0, import_react.useMemo)(() => {
		let list = state.transactions;
		if (txTypeFilter !== "all") list = list.filter((t) => t.type === txTypeFilter);
		if (txSearch.trim()) {
			const q = txSearch.trim().toLowerCase();
			list = list.filter((t) => t.category.toLowerCase().includes(q) || t.notes.toLowerCase().includes(q) || t.date.includes(q));
		}
		return list;
	}, [
		state.transactions,
		txSearch,
		txTypeFilter
	]);
	const handleAddTransaction = (e) => {
		e.preventDefault();
		const amountNum = Number(txAmount);
		const res = addTransaction({
			type: txType,
			category: txCategory || availableCategories[0] || "Lainnya",
			amount: amountNum,
			date: txDate,
			notes: txNotes.trim()
		});
		if (!res.ok) {
			showToast("error", res.error || "Gagal mencatat transaksi.");
			return;
		}
		setTxAmount("");
		setTxNotes("");
	};
	const handleAddCustomCategory = () => {
		const clean = newCategoryName.trim();
		if (!clean) return;
		updateFinanceState((prev) => {
			if (txType === "income") {
				if (prev.customIncomeCategories.includes(clean)) return prev;
				return {
					...prev,
					customIncomeCategories: [...prev.customIncomeCategories, clean]
				};
			}
			if (prev.customExpenseCategories.includes(clean)) return prev;
			return {
				...prev,
				customExpenseCategories: [...prev.customExpenseCategories, clean]
			};
		});
		setTxCategory(clean);
		setNewCategoryName("");
		showToast("success", `Kategori "${clean}" berhasil ditambahkan.`);
	};
	const triggerAutosaveBadge = () => {
		setSavedHint(true);
		window.setTimeout(() => setSavedHint(false), 2e3);
	};
	const handleConfirmDelete = () => {
		if (!pendingDelete) return;
		if (pendingDelete.kind === "tx") {
			deleteTransaction(pendingDelete.id);
			showToast("info", "Transaksi dihapus.");
		} else if (pendingDelete.kind === "asset") {
			updateFinanceState((p) => ({
				...p,
				assets: p.assets.filter((x) => x.id !== pendingDelete.id)
			}));
			showToast("info", "Aset dihapus.");
		} else if (pendingDelete.kind === "debt") {
			updateFinanceState((p) => ({
				...p,
				liabilities: p.liabilities.filter((x) => x.id !== pendingDelete.id)
			}));
			showToast("info", "Catatan utang dihapus.");
		} else if (pendingDelete.kind === "goal") {
			updateFinanceState((p) => ({
				...p,
				financialGoals: p.financialGoals.filter((x) => x.id !== pendingDelete.id)
			}));
			showToast("info", "Target tabungan dihapus.");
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
						children: ["Keuangan · ", financialSummary.periodLabel]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white",
						children: "Keuangan Pribadi"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-1 text-sm text-slate-500 dark:text-slate-400",
						children: "Pantau pemasukan, pengeluaran, tabungan, aset, dan utang secara jernih dan tenang."
					})
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 w-full sm:w-auto",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setSection("arus_kas"),
						className: `flex-1 sm:flex-none min-h-[42px] px-4 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap cursor-pointer ${section === "arus_kas" ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs" : "text-slate-600 dark:text-slate-400"}`,
						children: "Arus Kas & Transaksi"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setSection("neraca"),
						className: `flex-1 sm:flex-none min-h-[42px] px-4 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap cursor-pointer ${section === "neraca" ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs" : "text-slate-600 dark:text-slate-400"}`,
						children: "Aset, Utang & Tabungan"
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 overflow-x-auto",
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
						},
						{
							id: "all",
							label: "Semua"
						}
					].map((sc) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => setFinScope(sc.id),
						className: `min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${finScope === sc.id ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs" : "text-slate-500"}`,
						children: sc.label
					}, sc.id))
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: onOpenQuickFinance,
					className: "min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs sm:text-sm font-medium cursor-pointer",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-4 h-4" }), "Catat Transaksi Cepat"]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-4 sm:p-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-slate-500 flex items-center gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TrendingUp, { className: "w-4 h-4 text-emerald-500" }), "Total Pemasukan"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-2 text-xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400",
								children: formatIDR(financialSummary.totalIncome, true)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-xs text-slate-500",
								children: "Uang masuk periode ini"
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-4 sm:p-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-slate-500 flex items-center gap-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TrendingDown, { className: "w-4 h-4 text-rose-500" }), "Total Pengeluaran"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-2 text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white",
								children: formatIDR(financialSummary.totalExpenses, true)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-1 text-xs text-slate-500",
								children: ["Cicilan utang: ", formatIDR(financialSummary.totalDebtPayments, true)]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-4 sm:p-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1.5 text-xs text-slate-500",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Sisa Kas Bersih" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InfoTooltip, {
									label: "Sisa Kas & Rasio Tabungan",
									explanation: "Selisih antara pemasukan dan seluruh pengeluaran pada periode ini. Rasio tabungan menunjukkan persen pemasukan yang berhasil disisihkan."
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: `mt-2 text-xl font-bold font-mono tabular-nums ${financialSummary.netCashFlow >= 0 ? "text-teal-600 dark:text-teal-400" : "text-rose-600 dark:text-rose-400"}`,
								children: [financialSummary.netCashFlow >= 0 ? "+" : "", formatIDR(financialSummary.netCashFlow, true)]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-1 text-xs text-slate-500",
								children: [
									"Rasio tabungan:",
									" ",
									financialSummary.savingsRatio !== null ? `${financialSummary.savingsRatio}%` : "—"
								]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-4 sm:p-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1.5 text-xs text-slate-500",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wallet, { className: "w-4 h-4 text-teal-500" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Kekayaan Bersih" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(InfoTooltip, {
										label: "Kekayaan Bersih",
										explanation: "Total seluruh aset yang Anda miliki dikurangi sisa utang saat ini."
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-2 text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white",
								children: formatIDR(financialSummary.netWorth, true)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-1 text-xs text-slate-500",
								children: [
									"Aset ",
									formatIDR(financialSummary.totalAssets, true),
									" · Utang",
									" ",
									formatIDR(financialSummary.totalLiabilities, true)
								]
							})
						]
					})
				]
			}),
			section === "arus_kas" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 lg:grid-cols-12 gap-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleAddTransaction,
					className: "lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 space-y-4 h-fit",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold text-slate-900 dark:text-white",
							children: "Catat Pemasukan atau Pengeluaran"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500 mt-0.5",
							children: "Pilih jenis dan kategori siap pakai, lalu masukkan nominalnya."
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-2 gap-2",
							children: [
								{
									id: "expense",
									label: "Pengeluaran"
								},
								{
									id: "income",
									label: "Pemasukan"
								},
								{
									id: "saving",
									label: "Tabungan"
								},
								{
									id: "debt_payment",
									label: "Bayar Utang"
								}
							].map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => {
									const next = t.id;
									setTxType(next);
									const cats = next === "income" ? state.financeState.customIncomeCategories : state.financeState.customExpenseCategories;
									setTxCategory(cats[0] || "Lainnya");
								},
								className: `min-h-[44px] px-3 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${txType === t.id ? "border-teal-600 bg-teal-600 text-white" : "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"}`,
								children: t.label
							}, t.id))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1",
							children: "Nominal (Rp)"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "number",
							inputMode: "numeric",
							min: 1,
							value: txAmount,
							onChange: (e) => setTxAmount(e.target.value),
							placeholder: "Contoh: 250000",
							className: "w-full min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-base font-mono tabular-nums text-slate-900 dark:text-white"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-medium text-slate-600 dark:text-slate-300 mb-2",
							children: "Pilih Kategori"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap gap-1.5",
							children: availableCategories.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setTxCategory(c),
								className: `min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-medium cursor-pointer ${txCategory === c ? "border-teal-600 bg-teal-600/10 text-teal-700 dark:text-teal-300" : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"}`,
								children: c
							}, c))
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs text-slate-500 mb-1",
								children: "Tanggal"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "date",
								value: txDate,
								onChange: (e) => setTxDate(e.target.value),
								className: "w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-xs text-slate-500 mb-1",
								children: "Keterangan (Opsional)"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: txNotes,
								onChange: (e) => setTxNotes(e.target.value),
								placeholder: "Contoh: Belanja kebutuhan rumah",
								className: "w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
							})] })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							className: "w-full min-h-[46px] py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold cursor-pointer",
							children: "Simpan Transaksi"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: newCategoryName,
								onChange: (e) => setNewCategoryName(e.target.value),
								placeholder: "Tambah kategori baru...",
								className: "flex-1 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-white"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: handleAddCustomCategory,
								className: "min-h-[42px] px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap",
								children: "+ Kategori"
							})]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "lg:col-span-7 space-y-5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-sm font-semibold text-slate-900 dark:text-white",
								children: "Pengeluaran Terbesar per Kategori"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 mt-0.5 mb-3",
								children: "Membantu melihat pos pengeluaran mana yang paling banyak menyerap anggaran Anda."
							}),
							financialSummary.expenseByCategory.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyStateCard, {
								title: "Belum ada pengeluaran tercatat",
								description: "Begitu Anda mencatat pengeluaran pada periode ini, grafik kategori terbesar akan tampil otomatis di sini."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "h-56 w-full",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ResponsiveContainer, {
									width: "100%",
									height: "100%",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(BarChart, {
										data: financialSummary.expenseByCategory.slice(0, 6),
										layout: "vertical",
										margin: {
											top: 4,
											right: 16,
											left: 10,
											bottom: 4
										},
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CartesianGrid, {
												strokeDasharray: "3 3",
												stroke: "#334155",
												strokeOpacity: .2
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XAxis, {
												type: "number",
												tickFormatter: (v) => formatIDR(Number(v), true),
												tick: {
													fill: "#94A3B8",
													fontSize: 10
												}
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(YAxis, {
												type: "category",
												dataKey: "category",
												width: 108,
												tick: {
													fill: "#94A3B8",
													fontSize: 11
												}
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tooltip, {
												formatter: (val) => formatIDR(Number(val)),
												contentStyle: {
													backgroundColor: "#0F172A",
													borderColor: "#1E293B",
													borderRadius: "0.75rem",
													fontSize: "12px",
													color: "#F8FAFC"
												}
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bar, {
												dataKey: "amount",
												name: "Jumlah",
												fill: "#0D9488",
												radius: [
													0,
													6,
													6,
													0
												]
											})
										]
									})
								})
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col sm:flex-row sm:items-center justify-between gap-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
								className: "text-sm font-semibold text-slate-900 dark:text-white",
								children: [
									"Riwayat Transaksi (",
									filteredTransactions.length,
									")"
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative flex-1 sm:w-48",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "search",
										value: txSearch,
										onChange: (e) => setTxSearch(e.target.value),
										placeholder: "Cari transaksi...",
										className: "w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-8 pr-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									"aria-label": "Filter jenis transaksi",
									value: txTypeFilter,
									onChange: (e) => setTxTypeFilter(e.target.value),
									className: "min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "all",
											children: "Semua"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "income",
											children: "Pemasukan"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "expense",
											children: "Pengeluaran"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "saving",
											children: "Tabungan"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "debt_payment",
											children: "Utang"
										})
									]
								})]
							})]
						}), filteredTransactions.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(EmptyStateCard, {
							title: "Tidak ada transaksi ditemukan",
							description: "Catat pemasukan atau pengeluaran pertama Anda menggunakan formulir di samping."
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "divide-y divide-slate-100 dark:divide-slate-800/80 max-h-80 overflow-y-auto",
							children: filteredTransactions.slice(0, 30).map((tx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "py-3 flex items-center justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-sm font-medium text-slate-900 dark:text-white truncate",
										children: [tx.category, tx.notes ? ` — ${tx.notes}` : ""]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs text-slate-500",
										children: [
											tx.date,
											" ·",
											" ",
											tx.type === "income" ? "Pemasukan" : tx.type === "expense" ? "Pengeluaran" : tx.type === "saving" ? "Tabungan" : "Cicilan Utang"
										]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2 shrink-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: `text-sm font-mono font-semibold tabular-nums ${tx.type === "income" ? "text-emerald-600 dark:text-emerald-400" : tx.type === "saving" ? "text-teal-600 dark:text-teal-400" : "text-slate-900 dark:text-slate-100"}`,
										children: [tx.type === "income" ? "+" : "-", formatIDR(tx.amount)]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setPendingDelete({
											kind: "tx",
											id: tx.id,
											label: `${tx.category} (${formatIDR(tx.amount)})`
										}),
										"aria-label": `Hapus transaksi ${tx.category}`,
										className: "min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-4 h-4" })
									})]
								})]
							}, tx.id))
						})]
					})]
				})]
			}),
			section === "neraca" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 lg:grid-cols-3 gap-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 space-y-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "text-sm font-semibold text-slate-900 dark:text-white",
										children: "Dana Darurat & Aset"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InfoTooltip, {
										label: "Dana Darurat",
										explanation: "Simpanan khusus untuk keadaan tak terduga (misalnya 6–12 kali pengeluaran bulanan). Perubahan angka tersimpan otomatis."
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-xs font-mono font-semibold text-teal-600 dark:text-teal-400",
									children: [financialSummary.emergencyFundProgressPercent, "%"]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mt-2 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "h-full bg-teal-600 rounded-full transition-all",
									style: { width: `${financialSummary.emergencyFundProgressPercent}%` }
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-3 grid grid-cols-2 gap-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs text-slate-500 mb-1",
									children: "Tersedia (Rp)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									inputMode: "numeric",
									value: state.financeState.emergencyFundCurrent,
									onChange: (e) => {
										updateFinanceState((p) => ({
											...p,
											emergencyFundCurrent: Math.max(0, Number(e.target.value) || 0)
										}));
										triggerAutosaveBadge();
									},
									className: "w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs text-slate-500 mb-1",
									children: "Target (Rp)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									inputMode: "numeric",
									value: state.financeState.emergencyFundTarget,
									onChange: (e) => {
										updateFinanceState((p) => ({
											...p,
											emergencyFundTarget: Math.max(0, Number(e.target.value) || 0)
										}));
										triggerAutosaveBadge();
									},
									className: "w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
								})] })]
							}),
							savedHint && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1.5 text-[11px] text-teal-600 dark:text-teal-400",
								children: "Tersimpan otomatis"
							})
						] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs font-semibold text-slate-700 dark:text-slate-300",
									children: [
										"Daftar Aset (",
										formatIDR(financialSummary.totalAssets, true),
										")"
									]
								}),
								state.financeState.assets.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500",
									children: "Belum ada aset yang dicatat."
								}) : state.financeState.assets.map((a) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2 text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-slate-700 dark:text-slate-300 truncate",
										children: a.name
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2 shrink-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono font-medium tabular-nums text-slate-900 dark:text-white",
											children: formatIDR(a.value, true)
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setPendingDelete({
												kind: "asset",
												id: a.id,
												label: a.name
											}),
											"aria-label": `Hapus aset ${a.name}`,
											className: "p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" })
										})]
									})]
								}, a.id)),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-col sm:flex-row gap-2 pt-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										value: assetName,
										onChange: (e) => setAssetName(e.target.value),
										placeholder: "Contoh: Tabungan / Emas",
										className: "flex-1 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-white"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex gap-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "number",
											inputMode: "numeric",
											value: assetValue,
											onChange: (e) => setAssetValue(e.target.value),
											placeholder: "Nilai Rp",
											className: "flex-1 sm:w-28 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => {
												if (!assetName.trim() || Number(assetValue) <= 0) {
													showToast("error", "Isi nama aset dan nilainya lebih dari Rp 0.");
													return;
												}
												updateFinanceState((p) => ({
													...p,
													assets: [...p.assets, {
														id: `ast-${Date.now()}`,
														name: assetName.trim(),
														category: "Aset",
														value: Number(assetValue)
													}]
												}));
												setAssetName("");
												setAssetValue("");
												showToast("success", "Aset ditambahkan.");
											},
											"aria-label": "Tambah aset",
											className: "min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-teal-600 text-white cursor-pointer shrink-0",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-4 h-4" })
										})]
									})]
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-sm font-semibold text-slate-900 dark:text-white",
									children: "Daftar Utang & Cicilan"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs font-mono font-semibold text-rose-500",
									children: formatIDR(financialSummary.totalLiabilities, true)
								})]
							}),
							state.financeState.liabilities.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-emerald-600 dark:text-emerald-400 py-2",
								children: "Tidak ada utang tercatat saat ini."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-2.5",
								children: state.financeState.liabilities.map((l) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start justify-between gap-2 text-xs pb-2.5 border-b border-slate-100 dark:border-slate-800/70 last:border-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "font-medium text-slate-900 dark:text-white",
										children: l.name
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-[11px] text-slate-500",
										children: [
											"Cicilan ",
											formatIDR(l.monthlyPayment, true),
											"/bln"
										]
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2 shrink-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono font-medium tabular-nums text-slate-900 dark:text-white",
											children: formatIDR(l.balance, true)
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setPendingDelete({
												kind: "debt",
												id: l.id,
												label: l.name
											}),
											"aria-label": `Hapus utang ${l.name}`,
											className: "p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" })
										})]
									})]
								}, l.id))
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: debtName,
									onChange: (e) => setDebtName(e.target.value),
									placeholder: "Nama utang (contoh: KPR Rumah)",
									className: "w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-white"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex gap-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "number",
											inputMode: "numeric",
											value: debtBalance,
											onChange: (e) => setDebtBalance(e.target.value),
											placeholder: "Sisa Rp",
											className: "flex-1 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "number",
											inputMode: "numeric",
											value: debtMonthly,
											onChange: (e) => setDebtMonthly(e.target.value),
											placeholder: "Cicilan/bln",
											className: "flex-1 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => {
												if (!debtName.trim() || Number(debtBalance) <= 0) {
													showToast("error", "Isi nama utang dan sisa nominalnya.");
													return;
												}
												updateFinanceState((p) => ({
													...p,
													liabilities: [...p.liabilities, {
														id: `lia-${Date.now()}`,
														name: debtName.trim(),
														category: "Utang",
														balance: Number(debtBalance),
														monthlyPayment: Number(debtMonthly) || 0,
														interestRate: 0
													}]
												}));
												setDebtName("");
												setDebtBalance("");
												setDebtMonthly("");
												showToast("success", "Catatan utang ditambahkan.");
											},
											"aria-label": "Tambah utang",
											className: "min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-teal-600 text-white cursor-pointer shrink-0",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-4 h-4" })
										})
									]
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 space-y-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-sm font-semibold text-slate-900 dark:text-white",
									children: "Target Tabungan"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-xs font-mono font-semibold text-teal-600 dark:text-teal-400",
									children: [financialSummary.financialGoalProgressPercent, "%"]
								})]
							}),
							state.financeState.financialGoals.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 py-2",
								children: "Belum ada target tabungan khusus. Tambahkan target seperti dana pendidikan atau liburan keluarga."
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-3",
								children: state.financeState.financialGoals.map((fg) => {
									const pct = fg.targetAmount > 0 ? Math.min(100, Math.round(fg.currentAmount / fg.targetAmount * 100)) : 0;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between gap-2 text-xs",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-medium text-slate-900 dark:text-white truncate",
													children: fg.name
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-1.5 shrink-0",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "font-mono text-teal-600 dark:text-teal-400",
														children: [pct, "%"]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
														type: "button",
														onClick: () => setPendingDelete({
															kind: "goal",
															id: fg.id,
															label: fg.name
														}),
														"aria-label": `Hapus target ${fg.name}`,
														className: "p-1 text-slate-400 hover:text-rose-500 cursor-pointer",
														children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" })
													})]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden",
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "h-full bg-teal-600 rounded-full",
													style: { width: `${pct}%` }
												})
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-[11px] font-mono text-slate-500",
												children: [
													formatIDR(fg.currentAmount, true),
													" / ",
													formatIDR(fg.targetAmount, true)
												]
											})
										]
									}, fg.id);
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: fgName,
									onChange: (e) => setFgName(e.target.value),
									placeholder: "Nama target (contoh: Dana Pendidikan)",
									className: "w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-white"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex gap-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "number",
											inputMode: "numeric",
											value: fgCurrent,
											onChange: (e) => setFgCurrent(e.target.value),
											placeholder: "Terkumpul",
											className: "flex-1 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "number",
											inputMode: "numeric",
											value: fgTarget,
											onChange: (e) => setFgTarget(e.target.value),
											placeholder: "Target Rp",
											className: "flex-1 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => {
												if (!fgName.trim() || Number(fgTarget) <= 0) {
													showToast("error", "Isi nama target dan nominal targetnya.");
													return;
												}
												updateFinanceState((p) => ({
													...p,
													financialGoals: [...p.financialGoals, {
														id: `fg-${Date.now()}`,
														name: fgName.trim(),
														currentAmount: Number(fgCurrent) || 0,
														targetAmount: Number(fgTarget),
														targetDate: "2028-12-31"
													}]
												}));
												setFgName("");
												setFgCurrent("");
												setFgTarget("");
												showToast("success", "Target tabungan ditambahkan.");
											},
											"aria-label": "Tambah target tabungan",
											className: "min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-teal-600 text-white cursor-pointer shrink-0",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "w-4 h-4" })
										})
									]
								})]
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConfirmDialog, {
				open: Boolean(pendingDelete),
				title: "Konfirmasi penghapusan",
				description: `Yakin ingin menghapus "${pendingDelete?.label || ""}"? Data yang dihapus tidak dapat dikembalikan.`,
				confirmLabel: "Ya, Hapus",
				onConfirm: handleConfirmDelete,
				onCancel: () => setPendingDelete(null)
			})
		]
	});
};
export { FinanceView };
