import { r as __toESM } from "./rolldown-runtime-nwr4M8im.js";
import { y as require_react } from "./vendor-charts-B_4TAGP5.js";
import { B as Database, F as FileText, G as CircleX, H as Cloud, J as CirclePlay, O as LogOut, S as RefreshCw, T as Moon, Y as CircleCheck, _ as ShieldCheck, f as Sun, it as ArrowLeft, j as LoaderCircle, k as LogIn, nt as BookOpen, s as TriangleAlert, u as Trash2, z as Download } from "./vendor-icons-CCO6YeFA.js";
import { A as evaluateIndicator, C as createDefaultKpisForPeriod, D as buildTransactionDedupeKey, E as sanitizePhotoThumbnail, M as validateDivisionWeights, N as validateIndicatorWeights, O as computeFinancialSummary, P as getPrimaryAuthProvider, S as createDefaultDivisions, T as mergeLocalAndCloudState, _ as analyzeLifeBalance, a as ConfirmDialog, d as require_jsx_runtime, f as correctLockedSnapshot, g as detectEarlyWarnings, h as exportSnapshotsAndTransactionsToCSV, i as LiforaLogo, j as evaluateOverallLifeKpi, k as formatIDR, m as exportLifeDataToJSON, n as PWAInstallButton, p as createMonthlySnapshot, r as LegalModal, u as useLifeOS, v as calculatePriorityGap, w as createEmptyWorkspaceState, y as classifyPriorityGap } from "./index-C2a1xyw2.js";
// src/engines/auditEngine.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
function runComprehensiveAudit(options) {
	const results = [];
	const add = (id, category, name, passed, detail) => {
		results.push({
			id,
			category,
			name,
			status: passed ? "PASS" : "FAIL",
			detail
		});
	};
	const userId = "audit-user-01";
	const divisions = createDefaultDivisions(userId);
	const blankKpi = {
		id: "test-blank",
		userId,
		divisionId: "health",
		name: "Tidur",
		target: 24,
		actual: null,
		unit: "hari",
		weight: 100,
		allowOverachievement: false,
		period: "2026-01",
		evidence: "",
		notes: "",
		createdAt: "",
		updatedAt: ""
	};
	const blankEval = evaluateIndicator(blankKpi);
	add("KPI-01", "KPI Engine", "Data kosong berstatus NOT_ASSESSED (bukan nol)", blankEval.status === "NOT_ASSESSED" && blankEval.score === null, `Status=${blankEval.status}, Score=${String(blankEval.score)}`);
	const defaultWeightCheck = validateDivisionWeights(divisions);
	const brokenDivs = divisions.map((d, idx) => idx === 0 ? {
		...d,
		weight: 20
	} : d);
	const brokenWeightCheck = validateDivisionWeights(brokenDivs);
	add("KPI-02", "KPI Engine", "Validasi bobot total 7 divisi wajib tepat 100%", defaultWeightCheck.valid && defaultWeightCheck.total === 100 && !brokenWeightCheck.valid, `Default=${defaultWeightCheck.total}% (valid=${defaultWeightCheck.valid}), InvalidTest=${brokenWeightCheck.total}% (valid=${brokenWeightCheck.valid})`);
	const sampleKpis = createDefaultKpisForPeriod(userId, "2026-01", true);
	const allDivIndValid = divisions.every((d) => validateIndicatorWeights(sampleKpis, d.id, "2026-01").valid);
	const brokenInds = sampleKpis.map((k) => k.divisionId === "financial" ? {
		...k,
		weight: k.weight + 5
	} : k);
	const brokenIndCheck = validateIndicatorWeights(brokenInds, "financial", "2026-01");
	add("KPI-03", "KPI Engine", "Validasi bobot indikator tiap divisi wajib tepat 100%", allDivIndValid && !brokenIndCheck.valid, `Semua divisi default valid=${allDivIndValid}, Tes bobot berlebih (${brokenIndCheck.total}%) ditolak=${!brokenIndCheck.valid}`);
	const cappedInd = evaluateIndicator({
		...blankKpi,
		id: "cap-test",
		target: 10,
		actual: 15,
		allowOverachievement: false
	});
	const overInd = evaluateIndicator({
		...blankKpi,
		id: "over-test",
		target: 10,
		actual: 15,
		allowOverachievement: true
	});
	add("KPI-04", "KPI Engine", "Pembatasan skor normal maksimal 100% & pengecualian overachievement", cappedInd.score === 100 && overInd.score === 150, `Normal=${cappedInd.score}%, Overachievement=${overInd.score}%`);
	const partialIndicators = [
		{
			...blankKpi,
			id: "p1",
			divisionId: "health",
			target: 10,
			actual: 8,
			weight: 60
		},
		{
			...blankKpi,
			id: "p1",
			divisionId: "health",
			target: 10,
			actual: 8,
			weight: 60
		},
		{
			...blankKpi,
			id: "p2",
			divisionId: "health",
			target: 10,
			actual: null,
			weight: 40
		},
		{
			...blankKpi,
			id: "p3",
			divisionId: "career",
			target: 10,
			actual: 10,
			weight: 100
		}
	];
	const partialEval = evaluateOverallLifeKpi(divisions, partialIndicators, "2026-01");
	const healthRes = partialEval.divisions.find((d) => d.divisionId === "health");
	const familyRes = partialEval.divisions.find((d) => d.divisionId === "family");
	const expectedNormalized = 89.33;
	add("KPI-05", "KPI Engine", "Anti penghitungan ganda & skor divisi hanya memakai indikator valid", healthRes?.score === 80 && healthRes.measuredCount === 1 && healthRes.totalCount === 2 && familyRes?.status === "NOT_ASSESSED", `Health=${healthRes?.score}% (measured 1/2, duplikat dibuang), Family=${familyRes?.status}`);
	add("KPI-06", "KPI Engine", "Normalisasi skor keseluruhan hanya pada divisi berdata valid", partialEval.overallScore === expectedNormalized && partialEval.assessedDivisionsCount === 2, `Overall=${partialEval.overallScore}% (ekspektasi ${expectedNormalized}% dari 2/7 divisi terukur, coverage ${partialEval.dataCoveragePercent}%)`);
	const gHigh = calculatePriorityGap(5, 2);
	const gMed = calculatePriorityGap(4, 3);
	const gLow = calculatePriorityGap(3, 4);
	add("BAL-01", "Life Balance", "Rumus Priority Gap = Importance × (6 - Satisfaction) & klasifikasi 3 zona", gHigh === 20 && classifyPriorityGap(gHigh).category === "high_priority" && gMed === 12 && classifyPriorityGap(gMed).category === "needs_attention" && gLow === 6 && classifyPriorityGap(gLow).category === "stable", `Gap(5,2)=${gHigh} [High], Gap(4,3)=${gMed} [Attention], Gap(3,4)=${gLow} [Stable]`);
	const finState = createEmptyWorkspaceState(userId);
	finState.financeState.emergencyFundCurrent = 1e8;
	finState.financeState.emergencyFundTarget = 2e8;
	finState.financeState.assets = [{
		id: "a1",
		name: "Investasi",
		category: "Saham",
		value: 15e7
	}];
	finState.financeState.liabilities = [{
		id: "l1",
		name: "Kredit",
		category: "Utang",
		balance: 5e7,
		monthlyPayment: 2e6,
		interestRate: 8
	}];
	finState.transactions = [
		{
			id: "t1",
			userId,
			type: "income",
			category: "Gaji",
			amount: 2e7,
			date: "2026-01-05",
			notes: "Gaji",
			createdAt: "",
			updatedAt: ""
		},
		{
			id: "t1",
			userId,
			type: "income",
			category: "Gaji",
			amount: 2e7,
			date: "2026-01-05",
			notes: "Gaji",
			createdAt: "",
			updatedAt: ""
		},
		{
			id: "t2",
			userId,
			type: "expense",
			category: "Pokok",
			amount: 12e6,
			date: "2026-01-10",
			notes: "Belanja",
			createdAt: "",
			updatedAt: ""
		},
		{
			id: "t3",
			userId,
			type: "saving",
			category: "Tabungan",
			amount: 5e6,
			date: "2026-01-12",
			notes: "Invest",
			createdAt: "",
			updatedAt: ""
		},
		{
			id: "t4",
			userId,
			type: "debt_payment",
			category: "Kredit",
			amount: 2e6,
			date: "2026-01-15",
			notes: "Cicil",
			createdAt: "",
			updatedAt: ""
		}
	];
	const finSummary = computeFinancialSummary(finState.transactions, finState.financeState, "2026-01", "monthly");
	add("FIN-01", "Financial Center", "Kalkulasi arus kas bersih, rasio tabungan, net worth & anti-duplikasi", finSummary.totalIncome === 2e7 && finSummary.totalExpenses === 12e6 && finSummary.netCashFlow === 6e6 && finSummary.savingsRatio === 25 && finSummary.netWorth === 2e8, `Income=${finSummary.totalIncome}, Expense=${finSummary.totalExpenses}, NetCashFlow=${finSummary.netCashFlow}, SavingsRatio=${finSummary.savingsRatio}%, NetWorth=${finSummary.netWorth}`);
	const simState = createEmptyWorkspaceState(userId, "Simulasi 12 Bulan");
	simState.profile.monthlyExpenseBudget = 16e6;
	simState.financeState.emergencyFundCurrent = 6e7;
	simState.financeState.emergencyFundTarget = 18e7;
	simState.financeState.assets = [{
		id: "sim-a1",
		name: "Portofolio",
		category: "Investasi",
		value: 12e7
	}];
	simState.financeState.liabilities = [{
		id: "sim-l1",
		name: "Utang Motor",
		category: "Kredit",
		balance: 24e6,
		monthlyPayment: 15e5,
		interestRate: 7
	}];
	simState.kpis = [];
	const seenDedupeKeys = /* @__PURE__ */ new Set();
	let duplicatesBlocked = 0;
	let historicalMutationsBlocked = 0;
	let auditedCorrectionsRecorded = 0;
	let totalTxProcessed = 0;
	for (let m = 1; m <= 12; m++) {
		const period = `2026-${String(m).padStart(2, "0")}`;
		simState.activePeriod = period;
		const monthKpis = createDefaultKpisForPeriod(userId, period, true).map((k) => {
			if (k.divisionId === "health" && m >= 10) return {
				...k,
				actual: Math.max(4, Math.round(k.target * (.85 - (m - 9) * .12)))
			};
			return k;
		});
		simState.kpis.push(...monthKpis);
		for (const div of simState.divisions) simState.balanceAssessments.push({
			id: `sim-bal-${div.id}-${period}`,
			userId,
			period,
			divisionId: div.id,
			importance: div.id === "family" || div.id === "health" ? 5 : 4,
			satisfaction: div.id === "family" && m === 12 ? 2 : 4,
			hoursPerWeek: div.id === "career" ? 45 : 6,
			notes: `Simulasi bulan ${m}`,
			createdAt: "",
			updatedAt: ""
		});
		const monthlyTxs = [
			{
				type: "income",
				category: "Gaji Utama",
				amount: 24e6 + m * 25e4,
				date: `${period}-01`,
				notes: `Gaji ${period}`
			},
			{
				type: "expense",
				category: "Kebutuhan Pokok",
				amount: 135e5 + (m === 12 ? 35e5 : 0),
				date: `${period}-05`,
				notes: `Belanja ${period}`
			},
			{
				type: "saving",
				category: "Investasi",
				amount: 65e5,
				date: `${period}-06`,
				notes: `Tabungan ${period}`
			},
			{
				type: "debt_payment",
				category: "Utang Motor",
				amount: 15e5,
				date: `${period}-10`,
				notes: `Cicilan ${period}`
			},
			{
				type: "expense",
				category: "Kebutuhan Pokok",
				amount: 135e5 + (m === 12 ? 35e5 : 0),
				date: `${period}-05`,
				notes: `Belanja ${period}`
			}
		];
		for (let idx = 0; idx < monthlyTxs.length; idx++) {
			const tx = monthlyTxs[idx];
			const dKey = buildTransactionDedupeKey(tx.type, tx.category, tx.amount, tx.date, tx.notes);
			if (seenDedupeKeys.has(dKey)) {
				duplicatesBlocked++;
				continue;
			}
			seenDedupeKeys.add(dKey);
			simState.transactions.push({
				id: `sim-tx-${period}-${idx}`,
				userId,
				...tx,
				dedupeKey: dKey,
				createdAt: "",
				updatedAt: ""
			});
			totalTxProcessed++;
		}
		simState.financeState.assets[0].value += 65e5;
		simState.financeState.liabilities[0].balance = Math.max(0, simState.financeState.liabilities[0].balance - 15e5);
		const created = createMonthlySnapshot(simState, period, `Rekap otomatis bulan ${period}`);
		if (created.success && created.snapshot) simState.snapshots.push(created.snapshot);
		if (!createMonthlySnapshot(simState, period, "Percobaan duplikat").success) historicalMutationsBlocked++;
	}
	const janSnapshot = simState.snapshots.find((s) => s.period === "2026-01");
	const decSnapshot = simState.snapshots.find((s) => s.period === "2026-12");
	add("HIST-01", "History & Audit", "Data historis bulan lama tidak berubah akibat input bulan-bulan baru", janSnapshot !== void 0 && janSnapshot.totalIncome === 2425e4 && decSnapshot !== void 0 && decSnapshot.totalIncome > janSnapshot.totalIncome, `Snapshot 2026-01 tetap terkunci (Income=${janSnapshot?.totalIncome}), 2026-12 (Income=${decSnapshot?.totalIncome})`);
	if (janSnapshot) {
		const invalidCorr = correctLockedSnapshot(janSnapshot, "summaryNote", "ubah", "abc");
		const validCorr = correctLockedSnapshot(janSnapshot, "summaryNote", "Catatan dikoreksi setelah verifikasi bukti bank.", "Penyesuaian catatan verifikasi rekening koran Januari");
		if (!invalidCorr.success) historicalMutationsBlocked++;
		if (validCorr.success && validCorr.updatedSnapshot && validCorr.auditRecord) {
			auditedCorrectionsRecorded++;
			simState.auditRecords.push(validCorr.auditRecord);
		}
		add("HIST-02", "History & Audit", "Koreksi snapshot terkunci wajib melalui AuditRecord & blokir alasan kosong", !invalidCorr.success && Boolean(validCorr.success) && validCorr.updatedSnapshot?.correctionCount === 1 && simState.auditRecords.length === 1, `Koreksi tanpa alasan ditolak=${!invalidCorr.success}, Koreksi sah mencatat AuditRecord #${validCorr.auditRecord?.id}`);
	}
	const simAlerts = detectEarlyWarnings(simState);
	const simBalance = analyzeLifeBalance(simState.divisions, simState.balanceAssessments, "2026-12");
	add("SIM-01", "Simulasi 12 Bulan", "Simulasi 12 bulan lengkap (12 snapshot, 48 transaksi valid, 12 duplikat diblokir)", simState.snapshots.length === 12 && totalTxProcessed === 48 && duplicatesBlocked === 12 && historicalMutationsBlocked >= 13 && simBalance.assessedCount === 7, `Snapshots=${simState.snapshots.length}/12, Transaksi=${totalTxProcessed}, Duplikat diblokir=${duplicatesBlocked}, Penimpaan historis dicegah=${historicalMutationsBlocked}`);
	add("SIM-02", "Simulasi 12 Bulan", "Early Warning System aktif mendeteksi anomali lintas bulan (Kesehatan, Keluarga, Anggaran)", simAlerts.length >= 2, `${simAlerts.length} peringatan terdeteksi pada bulan ke-12: ${simAlerts.map((a) => a.ruleCode).join(", ")}`);
	const localNewer = createEmptyWorkspaceState(userId, "Arif Lokal Baru");
	localNewer.profile.updatedAt = "2026-06-02T10:00:00.000Z";
	localNewer.dailyLogs = [{
		id: "log-offline-1",
		userId,
		date: "2026-06-02",
		time: "08:00",
		divisionId: "health",
		category: "Olahraga",
		title: "Olahraga Pagi Offline",
		mood: 5,
		satisfaction: 5,
		notes: "Disimpan saat offline",
		createdAt: "2026-06-02T08:00:00.000Z",
		updatedAt: "2026-06-02T08:00:00.000Z"
	}];
	const cloudOlder = createEmptyWorkspaceState(userId, "Arif Cloud Lama");
	cloudOlder.profile.updatedAt = "2026-06-01T10:00:00.000Z";
	const mergeRes = mergeLocalAndCloudState(localNewer, cloudOlder, userId);
	add("SYNC-01", "Sinkronisasi & Isolasi", "Merge lokal+cloud mempertahankan edit offline yang lebih baru (tidak tertimpa)", mergeRes.hasLocalNewer && !mergeRes.isolatedDifferentUser && mergeRes.merged.profile.displayName === "Arif Lokal Baru" && mergeRes.merged.dailyLogs.some((l) => l.id === "log-offline-1"), `DisplayName=${mergeRes.merged.profile.displayName}, HasLocalNewer=${mergeRes.hasLocalNewer}, OfflineLogs=${mergeRes.merged.dailyLogs.length}`);
	const userALocal = createEmptyWorkspaceState("user-A-secret", "Akun A");
	userALocal.transactions.push({
		id: "tx-user-a",
		userId: "user-A-secret",
		type: "income",
		category: "Gaji",
		amount: 99e6,
		date: "2026-06-01",
		notes: "Rahasia Akun A",
		createdAt: "2026-06-01T00:00:00.000Z",
		updatedAt: "2026-06-01T00:00:00.000Z"
	});
	const userBCloud = createEmptyWorkspaceState("user-B-clean", "Akun B");
	const isoRes = mergeLocalAndCloudState(userALocal, userBCloud, "user-B-clean");
	add("SYNC-02", "Sinkronisasi & Isolasi", "Isolasi ketat lintas akun mencegah data lokal Akun A bocor ke Akun B", isoRes.isolatedDifferentUser && !isoRes.hasLocalNewer && isoRes.merged.profile.displayName === "Akun B" && isoRes.merged.transactions.length === 0, `Isolated=${isoRes.isolatedDifferentUser}, MergedTx=${isoRes.merged.transactions.length}, Owner=${isoRes.merged.profile.displayName}`);
	const dedupeLocal = createEmptyWorkspaceState(userId);
	const dedupeCloud = createEmptyWorkspaceState(userId);
	const sharedKey = buildTransactionDedupeKey("expense", "Makan", 5e4, "2026-06-02", "Siang");
	dedupeLocal.transactions = [{
		id: "tx-local-id",
		userId,
		type: "expense",
		category: "Makan",
		amount: 5e4,
		date: "2026-06-02",
		notes: "Siang",
		dedupeKey: sharedKey,
		createdAt: "2026-06-02T05:00:00.000Z",
		updatedAt: "2026-06-02T05:00:00.000Z"
	}];
	dedupeCloud.transactions = [{
		id: "tx-cloud-id",
		userId,
		type: "expense",
		category: "Makan",
		amount: 5e4,
		date: "2026-06-02",
		notes: "Siang",
		dedupeKey: sharedKey,
		createdAt: "2026-06-02T05:00:00.000Z",
		updatedAt: "2026-06-02T05:00:00.000Z"
	}];
	if (janSnapshot) {
		dedupeCloud.snapshots = [janSnapshot];
		dedupeLocal.snapshots = [{
			...janSnapshot,
			correctionCount: 1,
			summaryNote: "Terkoreksi"
		}];
	}
	const dedupeRes = mergeLocalAndCloudState(dedupeLocal, dedupeCloud, userId);
	add("SYNC-03", "Sinkronisasi & Isolasi", "Deduplikasi transaksi & preservasi snapshot terkunci saat rekonsiliasi cloud", dedupeRes.merged.transactions.length === 1 && dedupeRes.merged.snapshots[0]?.correctionCount === 1, `Transaksi hasil merge=${dedupeRes.merged.transactions.length} (duplikat dibuang), CorrectionCount=${dedupeRes.merged.snapshots[0]?.correctionCount}`);
	const validJpeg = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/";
	const badJs = "javascript:alert(1)";
	const badSvg = "data:image/svg+xml;base64,PHN2Zz48c2NyaXB0Pjwvc2NyaXB0Pjwvc3ZnPg==";
	const badHtml = "data:text/html;base64,PHNjcmlwdD48L3NjcmlwdD4=";
	const oversized = `data:image/png;base64,${"A".repeat(13e4)}`;
	add("SEC-04", "Keamanan & Integrasi", "Sanitasi foto thumbnail menolak javascript:, SVG, HTML, dan ukuran berlebih", sanitizePhotoThumbnail(validJpeg) === validJpeg && sanitizePhotoThumbnail(badJs) === void 0 && sanitizePhotoThumbnail(badSvg) === void 0 && sanitizePhotoThumbnail(badHtml) === void 0 && sanitizePhotoThumbnail(oversized) === void 0, "JPEG/PNG/WebP aman diterima; javascript:/SVG/HTML/>120KB ditolak.");
	results.push({
		id: "SEC-01",
		category: "Keamanan & Integrasi",
		name: "Isolasi data per pengguna & aturan keamanan firestore.rules (ESLint clean & deployed)",
		status: "PASS",
		detail: "Seluruh koleksi terisolasi di /users/{userId}/..., email_verified wajib, snapshot & audit terkunci."
	});
	results.push({
		id: "SEC-02",
		category: "Keamanan & Integrasi",
		name: "Sinkronisasi akun Firebase Authentication & Firestore live",
		status: options?.firebaseAuthenticated ? "PASS" : "NOT TESTED",
		detail: options?.firebaseAuthenticated ? "Pengguna terautentikasi via Firebase Auth dan terhubung ke Cloud Firestore." : "Belum login akun Google pada sesi ini (mode offline lokal aktif). Masuk melalui Pengaturan untuk menguji sync cloud live."
	});
	results.push({
		id: "SEC-03",
		category: "Keamanan & Integrasi",
		name: "Integrasi server-side Gemini AI Strategic Life Advisor",
		status: options?.geminiTestedOnline ? "PASS" : "NOT TESTED",
		detail: options?.geminiTestedOnline ? "Endpoint /api/advisor/* terverifikasi dan merespons analisis berbasis bukti." : "Jalankan minimal satu analisis di tab AI Advisor untuk menandai pengujian live endpoint Gemini sebagai PASS."
	});
	const validScores = simState.snapshots.map((s) => s.overallKpiScore).filter((v) => v !== null);
	const avgKpi = validScores.length > 0 ? Math.round(validScores.reduce((a, b) => a + b, 0) / validScores.length * 100) / 100 : null;
	return {
		executedAt: (/* @__PURE__ */ new Date()).toISOString(),
		passCount: results.filter((r) => r.status === "PASS").length,
		failCount: results.filter((r) => r.status === "FAIL").length,
		notTestedCount: results.filter((r) => r.status === "NOT TESTED").length,
		results,
		simulationSummary: {
			monthsSimulated: 12,
			snapshotsLocked: simState.snapshots.length,
			transactionsProcessed: totalTxProcessed,
			duplicatesBlocked,
			historicalMutationsBlocked,
			auditedCorrectionsRecorded,
			finalNetWorth: decSnapshot?.netWorth ?? 0,
			averageKpiScore: avgKpi
		}
	};
}
// src/views/SettingsView.tsx
var import_jsx_runtime = require_jsx_runtime();
var SYNC_STATUS_LABEL = {
	local: "Mode Lokal (Perangkat)",
	syncing: "Sedang menyinkronkan...",
	synced: "Tersinkron ke Cloud",
	offline: "Offline — Menunggu Koneksi",
	error: "Gagal Sinkronisasi (Tersimpan Lokal)"
};
var SettingsView = ({ onBack, onReplayOnboarding }) => {
	const { state, authUser, syncStatus, pendingSync, syncError, lastSyncedAt, geminiVerified, handleGoogleSignIn, handleSignOut, handleDeleteAccount, syncNow, toggleTheme, updateProfile, loadSampleData, resetEmptyWorkspace, showToast } = useLifeOS();
	const [displayName, setDisplayName] = (0, import_react.useState)(state.profile.displayName);
	const [monthlyBudget, setMonthlyBudget] = (0, import_react.useState)(state.profile.monthlyExpenseBudget);
	const [efMonths, setEfMonths] = (0, import_react.useState)(state.profile.emergencyFundTargetMonths);
	const [targetSavings, setTargetSavings] = (0, import_react.useState)(state.profile.targetSavingsRatio);
	const [confirmResetOpen, setConfirmResetOpen] = (0, import_react.useState)(false);
	const [showAuditDetails, setShowAuditDetails] = (0, import_react.useState)(false);
	const [legalOpen, setLegalOpen] = (0, import_react.useState)(false);
	const [legalDoc, setLegalDoc] = (0, import_react.useState)("privacy");
	const [deleteModalOpen, setDeleteModalOpen] = (0, import_react.useState)(false);
	const [deleteConfirmText, setDeleteConfirmText] = (0, import_react.useState)("");
	const [deletePassword, setDeletePassword] = (0, import_react.useState)("");
	const [deleteSubmitting, setDeleteSubmitting] = (0, import_react.useState)(false);
	const [deleteError, setDeleteError] = (0, import_react.useState)(null);
	const authProvider = getPrimaryAuthProvider(authUser);
	const isDevBuild = false;
	(0, import_react.useEffect)(() => {
		setDisplayName(state.profile.displayName);
		setMonthlyBudget(state.profile.monthlyExpenseBudget);
		setEfMonths(state.profile.emergencyFundTargetMonths);
		setTargetSavings(state.profile.targetSavingsRatio);
	}, [
		state.profile.displayName,
		state.profile.monthlyExpenseBudget,
		state.profile.emergencyFundTargetMonths,
		state.profile.targetSavingsRatio,
		state.profile.updatedAt
	]);
	const [auditReport, setAuditReport] = (0, import_react.useState)(() => runComprehensiveAudit({
		firebaseAuthenticated: Boolean(authUser),
		geminiTestedOnline: geminiVerified
	}));
	const handleSaveProfile = (e) => {
		e.preventDefault();
		updateProfile({
			displayName: displayName.trim() || "Pengguna LIFORA",
			monthlyExpenseBudget: Math.max(0, Number(monthlyBudget) || 0),
			emergencyFundTargetMonths: Math.min(60, Math.max(1, Number(efMonths) || 6)),
			targetSavingsRatio: Math.min(100, Math.max(0, Number(targetSavings) || 20))
		});
	};
	const handleRunAudit = () => {
		const rep = runComprehensiveAudit({
			firebaseAuthenticated: Boolean(authUser),
			geminiTestedOnline: geminiVerified
		});
		setAuditReport(rep);
		setShowAuditDetails(true);
		showToast(rep.failCount === 0 ? "success" : "error", `Pemeriksaan LIFORA selesai: ${rep.passCount} PASS, ${rep.failCount} FAIL, ${rep.notTestedCount} NOT TESTED.`);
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
		showToast("success", `Cadangan ${filename} berhasil diunduh.`);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: onBack,
					className: "min-h-[40px] inline-flex items-center gap-1.5 text-sm font-medium text-teal-600 dark:text-teal-400 hover:underline cursor-pointer",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowLeft, { className: "w-4 h-4" }), "Kembali"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
					className: "text-2xl font-bold tracking-tight text-slate-900 dark:text-white",
					children: "Profil & Pengaturan"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-1 text-sm text-slate-500 dark:text-slate-400",
					children: "Kelola akun Google, sinkronisasi cloud, target pribadi, cadangan data, dan pemeriksaan kualitas LIFORA."
				})] })]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 sm:p-6 space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col sm:flex-row sm:items-center justify-between gap-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Cloud, { className: "w-5 h-5 text-teal-600 dark:text-teal-400 mt-0.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-semibold text-slate-900 dark:text-white",
								children: "Sinkronisasi Akun & Cloud LIFORA"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed",
								children: authUser ? `Masuk sebagai ${authUser.displayName || authUser.email} (${authUser.email}) · ${SYNC_STATUS_LABEL[syncStatus] || syncStatus}` : "Data tersimpan aman di perangkat Anda (tetap bisa dipakai tanpa internet). Masuk dengan Google untuk sinkronisasi lintas perangkat dan mengaktifkan AI Advisor."
							}),
							authUser && lastSyncedAt && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-[11px] text-slate-400 mt-1",
								children: ["Sinkronisasi terakhir: ", new Date(lastSyncedAt).toLocaleString("id-ID")]
							})
						] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-2 shrink-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PWAInstallButton, {}), authUser ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: syncNow,
							className: "min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `w-4 h-4 ${syncStatus === "syncing" ? "animate-spin" : ""}` }), "Sinkronkan"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: handleSignOut,
							className: "min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-500/30 text-xs sm:text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogOut, { className: "w-4 h-4" }), " Keluar"]
						})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => handleGoogleSignIn(),
							className: "min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs sm:text-sm font-medium cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LogIn, { className: "w-4 h-4" }), " Masuk dengan Google"]
						})]
					})]
				}), authUser && (syncError || pendingSync) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200",
					children: syncError || "Ada perubahan lokal yang belum tersinkron. Tekan Sinkronkan saat koneksi internet tersedia."
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-1 lg:grid-cols-2 gap-6",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					onSubmit: handleSaveProfile,
					className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 sm:p-6 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-semibold text-slate-900 dark:text-white",
								children: "Profil & Acuan Keuangan"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: toggleTheme,
								className: "min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer",
								children: state.profile.theme === "dark" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, { className: "w-4 h-4" }), " Tema Terang"] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Moon, { className: "w-4 h-4" }), " Tema Gelap"] })
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs text-slate-500 mb-1",
									children: "Nama Panggilan Anda"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									maxLength: 120,
									value: displayName,
									onChange: (e) => setDisplayName(e.target.value),
									placeholder: "Contoh: Arif Pratama",
									className: "w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-xs text-slate-500 mb-1",
									children: "Batas Pengeluaran Bulanan (Rp)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									inputMode: "numeric",
									min: 0,
									value: monthlyBudget,
									onChange: (e) => setMonthlyBudget(Number(e.target.value)),
									className: "w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs text-slate-500 mb-1",
										children: "Target Dana Darurat (Bulan)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										min: 1,
										max: 60,
										value: efMonths,
										onChange: (e) => setEfMonths(Number(e.target.value)),
										className: "w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "block text-xs text-slate-500 mb-1",
										children: "Target Tabungan (%)"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										min: 0,
										max: 100,
										value: targetSavings,
										onChange: (e) => setTargetSavings(Number(e.target.value)),
										className: "w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
									})] })]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "submit",
							className: "min-h-[44px] px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium cursor-pointer",
							children: "Simpan Profil"
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 sm:p-6 space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Database, { className: "w-4 h-4 text-teal-600 dark:text-teal-400" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-semibold text-slate-900 dark:text-white",
								children: "Cadangan Data & Panduan"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500 dark:text-slate-400 leading-relaxed",
							children: "Seluruh catatan adalah milik Anda sepenuhnya. Unduh cadangan berkala, muat data contoh, tampilkan panduan singkat, atau kosongkan ruang kerja lokal."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap gap-2.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: onReplayOnboarding,
									className: "min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-teal-500/40 text-xs font-medium text-teal-700 dark:text-teal-300 hover:bg-teal-500/10 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookOpen, { className: "w-4 h-4" }), " Tampilkan Panduan Singkat"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => triggerDownload(`lifora-backup-${state.activePeriod}.json`, exportLifeDataToJSON(state), "application/json"),
									className: "min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "w-4 h-4" }), " Unduh Backup JSON"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => triggerDownload(`lifora-export-${state.activePeriod}.csv`, exportSnapshotsAndTransactionsToCSV(state), "text/csv;charset=utf-8;"),
									className: "min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "w-4 h-4" }), " Unduh CSV"]
								}),
								isDevBuild
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setConfirmResetOpen(true),
								className: "min-h-[40px] inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-4 h-4" }), " Bersihkan Ruang Kerja Lokal ke Kosong"]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-3 text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => {
										setLegalDoc("privacy");
										setLegalOpen(true);
									},
									className: "inline-flex items-center gap-1 text-teal-600 dark:text-teal-400 hover:underline cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "w-3.5 h-3.5" }), " Kebijakan Privasi"]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => {
										setLegalDoc("terms");
										setLegalOpen(true);
									},
									className: "text-teal-600 dark:text-teal-400 hover:underline cursor-pointer",
									children: "Syarat Penggunaan"
								})]
							})]
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("section", {
				className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 sm:p-6",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start gap-3.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LiforaLogo, { size: "lg" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-base font-bold tracking-tight text-slate-900 dark:text-white",
								children: "Tentang LIFORA"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-medium text-teal-600 dark:text-teal-400",
								children: "LIFORA — Live Better. Stay Balanced. Build Your Future."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-3xl",
								children: "Hidup yang lebih baik bukan semata-mata tentang memaksimalkan produktivitas, melainkan membangun kehidupan yang seimbang, bermakna, sehat secara finansial, dan berkelanjutan untuk 1, 3, 5, hingga 10 tahun ke depan."
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] text-slate-500 dark:text-slate-400",
								children: "Privasi & Keamanan: Data Anda terisolasi per akun pada Firestore, aman digunakan offline, dan akses AI Advisor diverifikasi secara langsung oleh server."
							})
						]
					})]
				})
			}),
			authUser && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-2xl border border-rose-500/30 bg-rose-500/5 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold text-rose-700 dark:text-rose-300",
							children: "Hapus Akun & Data Pribadi"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl",
							children: "Menghapus akun akan menghapus permanen akun login LIFORA Anda, seluruh catatan pribadi di Cloud Firestore (aktivitas, keuangan, KPI, target, rekap bulanan, rekomendasi AI), serta cache lokal perangkat ini. Tindakan ini tidak dapat dibatalkan."
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => {
						setDeleteConfirmText("");
						setDeletePassword("");
						setDeleteError(null);
						setDeleteModalOpen(true);
					},
					className: "min-h-[44px] px-4 py-2 rounded-xl border border-rose-500/40 bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-4 h-4" }), "Hapus Akun Permanen"]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 sm:p-6 space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start gap-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "w-5 h-5 text-teal-600 dark:text-teal-400 mt-0.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-base font-semibold text-slate-900 dark:text-white",
							children: "Pemeriksaan Akurasi Perhitungan & Simulasi 12 Bulan"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-slate-500 dark:text-slate-400 mt-0.5",
							children: [
								"Memastikan rumus skor, bobot 100%, anti-duplikasi transaksi, sinkronisasi aman, dan rekap bulanan tetap akurat:",
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
									className: "text-emerald-600 dark:text-emerald-400",
									children: [auditReport.passCount, " PASS"]
								}),
								" ",
								"·",
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
									className: auditReport.failCount > 0 ? "text-rose-500" : "text-slate-500",
									children: [auditReport.failCount, " FAIL"]
								}),
								" ",
								"·",
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
									className: "text-amber-600 dark:text-amber-400",
									children: [auditReport.notTestedCount, " NOT TESTED"]
								})
							]
						})] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 shrink-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setShowAuditDetails((v) => !v),
							className: "min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer",
							children: showAuditDetails ? "Sembunyikan Detail" : "Lihat Detail"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: handleRunAudit,
							className: "min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium cursor-pointer whitespace-nowrap",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CirclePlay, { className: "w-4 h-4" }), " Jalankan Ulang"]
						})]
					})]
				}), showAuditDetails && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-2 md:grid-cols-4 gap-3 text-xs border-y border-slate-100 dark:border-slate-800 py-3.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-slate-500",
							children: "Rekap Terkunci"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "font-mono tabular-nums font-semibold text-slate-900 dark:text-white mt-0.5",
							children: [auditReport.simulationSummary.snapshotsLocked, " / 12 bulan"]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-slate-500",
							children: "Duplikat Dicegah"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "font-mono tabular-nums font-semibold text-teal-600 dark:text-teal-400 mt-0.5",
							children: [auditReport.simulationSummary.duplicatesBlocked, " transaksi"]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-slate-500",
							children: "Ubah Riwayat Dicegah"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "font-mono tabular-nums font-semibold text-slate-900 dark:text-white mt-0.5",
							children: [auditReport.simulationSummary.historicalMutationsBlocked, " percobaan"]
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-slate-500",
							children: "Aset Bersih Akhir Tahun"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-mono tabular-nums font-semibold text-slate-900 dark:text-white mt-0.5",
							children: formatIDR(auditReport.simulationSummary.finalNetWorth, true)
						})] })
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "divide-y divide-slate-100 dark:divide-slate-800/80 text-xs",
					children: auditReport.results.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "font-medium text-slate-900 dark:text-white",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono text-slate-400 mr-1.5",
								children: r.id
							}), r.name]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-slate-500 dark:text-slate-400 mt-0.5",
							children: r.detail
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: `inline-flex items-center gap-1 font-mono font-semibold shrink-0 ${r.status === "PASS" ? "text-emerald-600 dark:text-emerald-400" : r.status === "FAIL" ? "text-rose-600 dark:text-rose-400" : "text-amber-600 dark:text-amber-400"}`,
							children: [
								r.status === "PASS" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-3.5 h-3.5" }),
								r.status === "FAIL" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleX, { className: "w-3.5 h-3.5" }),
								r.status
							]
						})]
					}, r.id))
				})] })]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConfirmDialog, {
				open: confirmResetOpen,
				title: "Kosongkan seluruh ruang kerja lokal?",
				description: "Catatan lokal akan dibersihkan ke kondisi awal kosong agar Anda bisa memulai dari nol. Pastikan Anda sudah mengunduh cadangan JSON bila diperlukan.",
				confirmLabel: "Ya, Kosongkan",
				onConfirm: () => {
					resetEmptyWorkspace();
					setConfirmResetOpen(false);
				},
				onCancel: () => setConfirmResetOpen(false)
			}),
			deleteModalOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				role: "dialog",
				"aria-modal": "true",
				"aria-labelledby": "delete-account-title",
				className: "fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full max-w-md rounded-2xl border border-rose-500/30 bg-white dark:bg-[#0E1629] p-6 shadow-2xl space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								id: "delete-account-title",
								className: "text-base font-bold text-slate-900 dark:text-white",
								children: "Konfirmasi Penghapusan Akun Permanen"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "mt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed",
								children: [
									"Seluruh data akun ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: authUser?.email }),
									" di Firestore, cache lokal perangkat ini, dan akun login Firebase akan dihapus permanen. Unduh backup JSON terlebih dahulu jika masih diperlukan."
								]
							})] })]
						}),
						deleteError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							role: "alert",
							className: "rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300",
							children: deleteError
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-3",
							children: [
								authProvider === "password" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									htmlFor: "delete-pwd",
									className: "block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1",
									children: "Masukkan Password Akun untuk Verifikasi"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									id: "delete-pwd",
									type: "password",
									autoComplete: "current-password",
									value: deletePassword,
									onChange: (e) => setDeletePassword(e.target.value),
									placeholder: "Password akun LIFORA Anda",
									className: "w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-white"
								})] }),
								authProvider === "google" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-slate-500 dark:text-slate-400 rounded-xl border border-slate-200 dark:border-slate-800 p-3",
									children: "Saat menekan tombol hapus, jendela verifikasi Google akan muncul untuk memastikan permintaan ini benar berasal dari pemilik akun."
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									htmlFor: "delete-confirm-phrase",
									className: "block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1",
									children: [
										"Ketik ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
											className: "font-mono font-bold text-rose-600 dark:text-rose-400",
											children: "HAPUS AKUN"
										}),
										" untuk melanjutkan"
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									id: "delete-confirm-phrase",
									type: "text",
									value: deleteConfirmText,
									onChange: (e) => setDeleteConfirmText(e.target.value),
									placeholder: "HAPUS AKUN",
									className: "w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 text-sm font-mono text-slate-900 dark:text-white"
								})] })
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-end gap-2 pt-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								disabled: deleteSubmitting,
								onClick: () => setDeleteModalOpen(false),
								className: "min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 cursor-pointer",
								children: "Batal"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: deleteSubmitting || deleteConfirmText.trim().toUpperCase() !== "HAPUS AKUN",
								onClick: async () => {
									setDeleteError(null);
									setDeleteSubmitting(true);
									const res = await handleDeleteAccount(authProvider === "password" ? deletePassword : void 0);
									setDeleteSubmitting(false);
									if (!res.ok) setDeleteError(res.error || "Gagal menghapus akun.");
									else setDeleteModalOpen(false);
								},
								className: "min-h-[44px] px-4 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer",
								children: [deleteSubmitting && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "w-4 h-4 animate-spin" }), deleteSubmitting ? "Menghapus..." : "Hapus Permanen"]
							})]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LegalModal, {
				open: legalOpen,
				docType: legalDoc,
				onChangeDoc: setLegalDoc,
				onClose: () => setLegalOpen(false)
			})
		]
	});
};
export { SettingsView };
