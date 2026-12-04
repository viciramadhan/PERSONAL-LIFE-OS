import { r as __toESM } from "./rolldown-runtime-nwr4M8im.js";
import { y as require_react } from "./vendor-charts-B_4TAGP5.js";
import { A as Lock, E as MessageSquare, F as FileText, V as Compass, Y as CircleCheck, _ as ShieldCheck, g as SlidersVertical, j as LoaderCircle, k as LogIn, m as Sparkles, q as CirclePlus, y as Send } from "./vendor-icons-CCO6YeFA.js";
import { c as formatPeriodLabel, d as require_jsx_runtime, s as InfoTooltip, u as useLifeOS } from "./index-C2a1xyw2.js";
// src/views/AIAdvisorView.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var READY_QUESTIONS = [
	{
		question: "Bagaimana kondisi kehidupan saya bulan ini?",
		hint: "Ringkasan menyeluruh dari semua aspek hidup Anda"
	},
	{
		question: "Apa yang perlu saya prioritaskan?",
		hint: "Fokus utama yang paling berdampak untuk minggu ini"
	},
	{
		question: "Bagaimana kondisi keuangan saya?",
		hint: "Cek arus kas, tabungan, dan dana darurat Anda"
	},
	{
		question: "Apakah kehidupan saya sudah seimbang?",
		hint: "Bandingkan perhatian di kesehatan, keluarga, dan karier"
	},
	{
		question: "Apa yang perlu saya perbaiki minggu ini?",
		hint: "Langkah kecil dan realistis agar kondisi membaik"
	},
	{
		question: "Apakah target 10 tahun saya masih realistis?",
		hint: "Selaraskan kebiasaan harian dengan arah jangka panjang"
	}
];
var ADVISOR_MODES = [
	{
		mode: "monthly_review",
		title: "Tinjauan Bulanan Lengkap",
		desc: "Gambaran kondisi bulan ini, perkembangan baik, risiko, dan 3 prioritas berikutnya."
	},
	{
		mode: "life_balance",
		title: "Cek Keseimbangan Hidup",
		desc: "Lihat aspek yang terlalu penuh atau justru kurang mendapat perhatian."
	},
	{
		mode: "goal_progress",
		title: "Evaluasi Target Utama",
		desc: "Ulas target yang berjalan lancar dan yang tertunda secara jujur."
	},
	{
		mode: "financial_scenario",
		title: "Simulasi Keuangan",
		desc: "Lihat dampak perubahan pemasukan, pengeluaran, dan tabungan sesuai asumsi Anda."
	},
	{
		mode: "early_warning",
		title: "Tinjauan Peringatan Dini",
		desc: "Pahami pola peringatan yang muncul dan langkah pencegahan ringan."
	},
	{
		mode: "strategic_recommendations",
		title: "Rekomendasi Langkah Prioritas",
		desc: "Hubungkan kebiasaan bulanan dengan rencana hidup jangka panjang."
	},
	{
		mode: "ten_year_review",
		title: "Tinjauan Visi 10 Tahun",
		desc: "Pastikan langkah hari ini tetap selaras dengan nilai hidup Anda."
	}
];
function renderFormattedReply(content) {
	const lines = content.split("\n");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "space-y-1.5",
		children: lines.map((rawLine, idx) => {
			const line = rawLine.trim();
			if (!line) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-1" }, idx);
			if (/^[1-5]\.\s+/.test(line)) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "pt-2 first:pt-0 text-xs font-bold text-teal-700 dark:text-teal-300",
				children: line
			}, idx);
			return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs leading-relaxed text-slate-800 dark:text-slate-100",
				children: line
			}, idx);
		})
	});
}
var AIAdvisorView = () => {
	const { state, authUser, handleGoogleSignIn, kpiEvaluation, runAdvisorAnalysis, sendAdvisorChat, adoptRecommendationToAction, showToast } = useLifeOS();
	const [activeSubTab, setActiveSubTab] = (0, import_react.useState)("chat");
	const [selectedMode, setSelectedMode] = (0, import_react.useState)("monthly_review");
	const [analyzing, setAnalyzing] = (0, import_react.useState)(false);
	const [activeReport, setActiveReport] = (0, import_react.useState)(state.aiRecommendations[0] || null);
	const [errorMsg, setErrorMsg] = (0, import_react.useState)(null);
	const [incomeGrowthPct, setIncomeGrowthPct] = (0, import_react.useState)(8);
	const [expenseCutPct, setExpenseCutPct] = (0, import_react.useState)(5);
	const [expectedReturnPct, setExpectedReturnPct] = (0, import_react.useState)(7);
	const [horizonYears, setHorizonYears] = (0, import_react.useState)(5);
	const [chatInput, setChatInput] = (0, import_react.useState)("");
	const [chatSending, setChatSending] = (0, import_react.useState)(false);
	const [adoptedKeys, setAdoptedKeys] = (0, import_react.useState)({});
	const chatBottomRef = (0, import_react.useRef)(null);
	const periodLabel = (0, import_react.useMemo)(() => formatPeriodLabel(state.activePeriod), [state.activePeriod]);
	const handleSendChat = async (text) => {
		const content = (text ?? chatInput).trim();
		if (!content || chatSending) return;
		if (content.length > 1500) {
			setErrorMsg("Pertanyaan maksimal 1.500 karakter agar tetap fokus.");
			return;
		}
		setChatInput("");
		setChatSending(true);
		setErrorMsg(null);
		const res = await sendAdvisorChat(content);
		setChatSending(false);
		if (!res.ok) {
			setErrorMsg(res.error || "Maaf, AI Advisor LIFORA sedang tidak bisa dihubungi.");
			showToast("error", res.error || "Gagal menghubungi AI Advisor.");
			return;
		}
		setTimeout(() => {
			chatBottomRef.current?.scrollIntoView({
				behavior: "smooth",
				block: "end"
			});
		}, 80);
	};
	const handleRunAnalysis = async (modeToRun) => {
		setSelectedMode(modeToRun);
		setAnalyzing(true);
		setErrorMsg(null);
		const res = await runAdvisorAnalysis(modeToRun, modeToRun === "financial_scenario" ? {
			kenaikanPemasukanTahunanPersen: incomeGrowthPct,
			efisiensiPengeluaranPersen: expenseCutPct,
			asumsiImbalHasilInvestasiTahunanPersen: expectedReturnPct,
			horizonProyeksiTahun: horizonYears,
			catatan: "Simulasi berdasarkan asumsi pengguna, bukan jaminan hasil."
		} : void 0);
		setAnalyzing(false);
		if (!res.ok || !res.recommendation) {
			setErrorMsg(res.error || "Gagal membuat analisis dari AI Advisor LIFORA.");
			showToast("error", res.error || "Gagal membuat analisis.");
			return;
		}
		setActiveReport(res.recommendation);
		showToast("success", "Analisis LIFORA selesai disusun berdasarkan data Anda.");
	};
	const handleAdopt = (item, key) => {
		const res = adoptRecommendationToAction(item);
		if (res.ok) setAdoptedKeys((prev) => ({
			...prev,
			[key]: true
		}));
		else showToast("error", res.error || "Gagal menambahkan ke Daftar Tindakan.");
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-end justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs font-medium text-teal-600 dark:text-teal-400",
						children: ["Asisten Pribadi LIFORA · ", periodLabel]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 mt-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "text-2xl font-bold tracking-tight text-slate-900 dark:text-white",
							children: "AI Advisor"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InfoTooltip, {
							label: "Tentang AI Advisor LIFORA",
							explanation: "AI Advisor LIFORA membaca catatan kehidupan, keuangan, dan target Anda yang sudah tersimpan untuk memberi saran yang tenang dan realistis. AI tidak pernah mengarang data atau mengubah catatan tanpa izin Anda."
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-1 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-3.5 h-3.5 text-teal-500 shrink-0" }),
							"Berdasarkan data Anda (Kelengkapan Data",
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-mono tabular-nums font-medium text-slate-700 dark:text-slate-200",
								children: [Math.round(kpiEvaluation.dataCoveragePercent), "%"]
							}),
							") · Dilindungi autentikasi akun Google & batas aman."
						]
					})
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "inline-flex rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 self-start sm:self-auto",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setActiveSubTab("chat"),
						className: `min-h-[40px] px-3.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${activeSubTab === "chat" ? "bg-teal-600 text-white" : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageSquare, { className: "w-3.5 h-3.5" }), "Tanya AI Advisor"]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setActiveSubTab("deep"),
						className: `min-h-[40px] px-3.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${activeSubTab === "deep" ? "bg-teal-600 text-white" : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "w-3.5 h-3.5" }), "Analisis & Simulasi"]
					})]
				})]
			}),
			!authUser && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-2xl border border-teal-500/30 bg-teal-50/70 dark:bg-teal-950/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "w-9 h-9 rounded-xl bg-teal-600/15 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-4 h-4" })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-sm font-semibold text-slate-900 dark:text-white",
						children: "Masuk dengan Google untuk mengaktifkan AI Advisor LIFORA"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-0.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed",
						children: "Demi melindungi privasi data pribadi dan keamanan layanan AI, setiap permintaan ke AI Advisor diverifikasi dengan sesi akun Google Anda."
					})] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => handleGoogleSignIn(),
					className: "min-h-[44px] px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogIn, { className: "w-4 h-4" }), "Masuk dengan Google"]
				})]
			}),
			errorMsg && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				role: "alert",
				className: "rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-700 dark:text-rose-300",
				children: errorMsg
			}),
			activeSubTab === "chat" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 lg:grid-cols-12 gap-5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("aside", {
					className: "lg:col-span-4 space-y-3",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 sm:p-5 space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-sm font-semibold text-slate-900 dark:text-white",
							children: "Pertanyaan Siap Pakai"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500 dark:text-slate-400 mt-0.5",
							children: "Ketuk salah satu pertanyaan di bawah untuk langsung mendapat panduan 5 bagian."
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-2",
							children: READY_QUESTIONS.map((item, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: chatSending,
								onClick: () => handleSendChat(item.question),
								className: "w-full min-h-[48px] text-left rounded-xl border border-slate-200 dark:border-slate-800 hover:border-teal-500/60 hover:bg-teal-500/5 px-3.5 py-2.5 transition-colors cursor-pointer disabled:opacity-50",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-semibold text-slate-900 dark:text-white leading-snug",
									children: item.question
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] text-slate-500 dark:text-slate-400 mt-0.5",
									children: item.hint
								})]
							}, idx))
						})]
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 sm:p-5 flex flex-col min-h-[540px] max-h-[720px]",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "pb-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-sm font-semibold text-slate-900 dark:text-white",
								children: "Percakapan dengan Asisten Kehidupan"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] text-slate-500 dark:text-slate-400",
								children: "Jawaban disusun rapi: Kondisi saat ini · Temuan penting · Risiko · Rekomendasi · Prioritas berikutnya"
							})] })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex-1 overflow-y-auto py-4 space-y-4",
							children: [
								state.chatHistory.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "py-10 px-4 text-center max-w-md mx-auto",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "w-11 h-11 rounded-2xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center mx-auto mb-3",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-5 h-5 text-teal-600 dark:text-teal-400" })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", {
											className: "text-base font-semibold text-slate-900 dark:text-white",
											children: ["Halo, ", state.profile.displayName]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed",
											children: "Anda bisa memilih salah satu pertanyaan siap pakai di samping, atau tulis apa pun yang sedang Anda pikirkan soal kesehatan, keluarga, pekerjaan, dan keuangan Anda."
										})
									]
								}) : state.chatHistory.map((msg) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: `max-w-[94%] sm:max-w-[88%] rounded-2xl px-4 py-3 ${msg.role === "user" ? "bg-teal-600 text-white text-xs leading-relaxed" : "bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80"}`,
										children: msg.role === "user" ? msg.content : renderFormattedReply(msg.content)
									}), msg.structuredItems && msg.structuredItems.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mt-2.5 space-y-2 w-full max-w-[94%] sm:max-w-[88%]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] font-medium text-slate-500 dark:text-slate-400",
											children: "Ingin menjadikan saran ini bagian dari Daftar Tindakan Anda?"
										}), msg.structuredItems.map((si, idx) => {
											const k = `${msg.id}-${idx}`;
											const adopted = adoptedKeys[k];
											return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/80 p-3.5 text-xs space-y-1.5",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "flex flex-col sm:flex-row sm:items-center justify-between gap-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
															className: "font-semibold text-slate-900 dark:text-white",
															children: si.title
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
															type: "button",
															disabled: adopted,
															onClick: () => handleAdopt(si, k),
															className: "min-h-[36px] inline-flex items-center justify-center gap-1.5 px-3 rounded-lg border border-teal-500/40 text-teal-700 dark:text-teal-300 hover:bg-teal-500/10 disabled:opacity-60 text-xs font-medium shrink-0 cursor-pointer",
															children: adopted ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-3.5 h-3.5" }), " Sudah di Daftar Tindakan"] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CirclePlus, { className: "w-3.5 h-3.5" }), " Tambah ke Daftar Tindakan"] })
														})]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "text-[11px] text-slate-600 dark:text-slate-300",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-medium text-slate-800 dark:text-slate-200",
																children: "Langkah:"
															}),
															" ",
															si.suggestedAction
														]
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "text-[11px] text-slate-500 dark:text-slate-400",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-medium",
																children: "Dasar data:"
															}),
															" ",
															si.supportingData
														]
													})
												]
											}, k);
										})]
									})]
								}, msg.id)),
								chatSending && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 py-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-4 h-4 animate-spin text-teal-500" }), "Sedang membaca catatan Anda dan menyusun saran..."]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { ref: chatBottomRef })
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
							onSubmit: (e) => {
								e.preventDefault();
								handleSendChat();
							},
							className: "pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								value: chatInput,
								onChange: (e) => setChatInput(e.target.value),
								placeholder: "Tulis pertanyaan Anda, mis. 'Apa yang paling perlu saya jaga bulan ini?'",
								className: "flex-1 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 text-xs text-slate-900 dark:text-white"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "submit",
								disabled: chatSending || !chatInput.trim(),
								className: "min-h-[44px] min-w-[44px] px-4 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-40 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer",
								"aria-label": "Kirim pertanyaan",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "w-4 h-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "hidden sm:inline",
									children: "Kirim"
								})]
							})]
						})
					]
				})]
			}),
			activeSubTab === "deep" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
						className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3",
						children: ADVISOR_MODES.map((m) => {
							const isSelected = selectedMode === m.mode;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: analyzing,
								onClick: () => handleRunAnalysis(m.mode),
								className: `min-h-[88px] text-left rounded-2xl border p-4 transition-colors cursor-pointer disabled:opacity-60 ${isSelected ? "border-teal-500 bg-teal-500/8 dark:bg-teal-500/10" : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 hover:border-teal-500/50"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs font-semibold text-slate-900 dark:text-white",
										children: m.title
									}), analyzing && isSelected ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-3.5 h-3.5 animate-spin text-teal-500 shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "w-3.5 h-3.5 text-teal-500 shrink-0" })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed",
									children: m.desc
								})]
							}, m.mode);
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-3 mb-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersVertical, { className: "w-4 h-4 text-teal-500" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "text-sm font-semibold text-slate-900 dark:text-white",
										children: "Atur Asumsi Simulasi Keuangan"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(InfoTooltip, {
										label: "Asumsi Simulasi",
										explanation: "Geser angka di bawah untuk melihat perkiraan dampak terhadap tabungan Anda. Ini adalah simulasi berdasarkan pilihan Anda, bukan jaminan hasil."
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: analyzing,
								onClick: () => handleRunAnalysis("financial_scenario"),
								className: "min-h-[42px] px-4 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-medium cursor-pointer",
								children: analyzing && selectedMode === "financial_scenario" ? "Menghitung simulasi..." : "Jalankan Simulasi Keuangan"
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between text-slate-500 mb-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Kenaikan Pemasukan/Thn" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono tabular-nums font-medium text-slate-900 dark:text-white",
										children: [incomeGrowthPct, "%"]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "range",
									min: 0,
									max: 30,
									value: incomeGrowthPct,
									onChange: (e) => setIncomeGrowthPct(Number(e.target.value)),
									className: "w-full accent-teal-600"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between text-slate-500 mb-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Hemat Pengeluaran" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono tabular-nums font-medium text-slate-900 dark:text-white",
										children: [expenseCutPct, "%"]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "range",
									min: 0,
									max: 30,
									value: expenseCutPct,
									onChange: (e) => setExpenseCutPct(Number(e.target.value)),
									className: "w-full accent-teal-600"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between text-slate-500 mb-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Perkiraan Hasil Tabungan/Thn" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono tabular-nums font-medium text-slate-900 dark:text-white",
										children: [expectedReturnPct, "%"]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "range",
									min: 2,
									max: 15,
									value: expectedReturnPct,
									onChange: (e) => setExpectedReturnPct(Number(e.target.value)),
									className: "w-full accent-teal-600"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex justify-between text-slate-500 mb-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Jangka Waktu" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono tabular-nums font-medium text-slate-900 dark:text-white",
										children: [horizonYears, " tahun"]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "range",
									min: 1,
									max: 10,
									value: horizonYears,
									onChange: (e) => setHorizonYears(Number(e.target.value)),
									className: "w-full accent-teal-600"
								})] })
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
						className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 sm:p-6 space-y-5",
						children: analyzing ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "py-14 flex flex-col items-center justify-center text-center",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-8 h-8 animate-spin text-teal-500 mb-3" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-medium text-slate-900 dark:text-white",
									children: "Menyusun laporan berdasarkan data Anda..."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500 mt-1",
									children: "Membaca skor kehidupan, keseimbangan, arus kas, dan target aktif."
								})
							]
						}) : !activeReport ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "py-12 flex flex-col items-center justify-center text-center px-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Compass, { className: "w-9 h-9 text-teal-500/70 mb-3" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-base font-semibold text-slate-900 dark:text-white",
									children: "Pilih Salah Satu Analisis di Atas"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md leading-relaxed",
									children: "Laporan akan disusun secara runtut dalam 5 bagian: Kondisi saat ini, Temuan penting, Risiko yang perlu diperhatikan, Rekomendasi tindakan, dan Prioritas berikutnya."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => handleRunAnalysis("monthly_review"),
									className: "mt-4 min-h-[44px] px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium cursor-pointer",
									children: "Buat Tinjauan Bulanan Sekarang"
								})
							]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "border-b border-slate-100 dark:border-slate-800 pb-4",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs text-slate-500",
										children: [
											"Tingkat Keyakinan Data:",
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
												className: "text-teal-600 dark:text-teal-400",
												children: activeReport.confidenceLevel === "high" ? "Tinggi" : activeReport.confidenceLevel === "medium" ? "Menengah" : "Rendah (Data Masih Terbatas)"
											}),
											" ",
											"· ",
											new Date(activeReport.createdAt).toLocaleString("id-ID")
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "mt-1 text-lg font-bold text-slate-900 dark:text-white",
										children: activeReport.title
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-3 text-xs font-semibold text-teal-700 dark:text-teal-300",
										children: "1. Kondisi saat ini"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-1 text-sm text-slate-700 dark:text-slate-300 leading-relaxed",
										children: activeReport.summary
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 md:grid-cols-2 gap-5 text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "font-semibold text-teal-700 dark:text-teal-300",
										children: "2. Temuan penting"
									}), activeReport.facts.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
										className: "space-y-1.5 text-slate-600 dark:text-slate-300 list-disc pl-4",
										children: activeReport.facts.map((f, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: f }, i))
									}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-slate-500",
										children: "Belum ada temuan tambahan dari data saat ini."
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "font-semibold text-amber-700 dark:text-amber-300",
											children: "3. Risiko yang perlu diperhatikan"
										}),
										activeReport.risks && activeReport.risks.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
											className: "space-y-1.5 text-slate-600 dark:text-slate-300 list-disc pl-4",
											children: activeReport.risks.map((r, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: r }, i))
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-slate-500",
											children: "Tidak ada risiko besar yang menonjol pada data saat ini."
										}),
										activeReport.assumptions.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "pt-2 border-t border-slate-100 dark:border-slate-800",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "font-medium text-slate-700 dark:text-slate-200 mb-1",
												children: "Asumsi & Batasan Data:"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
												className: "space-y-1 text-slate-500 dark:text-slate-400 list-disc pl-4",
												children: activeReport.assumptions.map((a, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: a }, i))
											})]
										})
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-xs font-semibold text-teal-700 dark:text-teal-300",
									children: "4. Rekomendasi tindakan"
								}), activeReport.items.map((item, idx) => {
									const adoptKey = `${activeReport.id}-${idx}`;
									const adopted = adoptedKeys[adoptKey];
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2 text-xs",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-start justify-between gap-3",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h4", {
													className: "text-sm font-semibold text-slate-900 dark:text-white",
													children: [
														idx + 1,
														". ",
														item.title
													]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "font-mono text-[11px] text-teal-600 dark:text-teal-400 shrink-0",
													children: [
														"Keyakinan:",
														" ",
														item.confidenceLevel === "high" ? "Tinggi" : item.confidenceLevel === "low" ? "Rendah" : "Menengah"
													]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-slate-600 dark:text-slate-300",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
														className: "text-slate-800 dark:text-slate-200",
														children: "Dasar data:"
													}),
													" ",
													item.supportingData
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-slate-600 dark:text-slate-300",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
														className: "text-slate-800 dark:text-slate-200",
														children: "Mengapa penting:"
													}),
													" ",
													item.reasoning
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-slate-500 dark:text-slate-400",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Asumsi:" }),
													" ",
													item.assumptions
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
													className: "text-teal-700 dark:text-teal-300 font-medium",
													children: ["Langkah disarankan: ", item.suggestedAction]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													disabled: adopted,
													onClick: () => handleAdopt(item, adoptKey),
													className: "min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl border border-teal-500/40 text-teal-700 dark:text-teal-300 hover:bg-teal-500/10 disabled:opacity-60 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer",
													children: adopted ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-3.5 h-3.5" }), " Masuk Daftar Tindakan"] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CirclePlus, { className: "w-3.5 h-3.5" }), " Tambah ke Daftar Tindakan"] })
												})]
											})
										]
									}, adoptKey);
								})]
							}),
							activeReport.items.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl border border-teal-500/30 bg-teal-500/8 dark:bg-teal-500/10 p-4 space-y-1.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "text-xs font-semibold text-teal-700 dark:text-teal-300",
										children: "5. Prioritas berikutnya"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm font-semibold text-slate-900 dark:text-white",
										children: activeReport.items[0].title
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs text-slate-600 dark:text-slate-300",
										children: ["Mulai dari langkah ini terlebih dahulu: ", activeReport.items[0].suggestedAction]
									})
								]
							}),
							activeReport.reflectionQuestions && activeReport.reflectionQuestions.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 p-4 text-xs space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "font-semibold text-slate-900 dark:text-white",
									children: "Pertanyaan Refleksi untuk Anda"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
									className: "space-y-1 text-slate-600 dark:text-slate-300 list-disc pl-4",
									children: activeReport.reflectionQuestions.map((q, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: q }, i))
								})]
							})
						] })
					})
				]
			})
		]
	});
};
export { AIAdvisorView };
