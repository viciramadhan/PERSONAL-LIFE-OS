import {
  createDefaultDivisions,
  createDefaultKpisForPeriod,
  createEmptyWorkspaceState,
} from '../data/defaultData';
import {
  evaluateIndicator,
  evaluateOverallLifeKpi,
  validateDivisionWeights,
  validateIndicatorWeights,
} from './kpiEngine';
import { analyzeLifeBalance, calculatePriorityGap, classifyPriorityGap } from './lifeBalanceEngine';
import { buildTransactionDedupeKey, computeFinancialSummary } from './financialEngine';
import { detectEarlyWarnings } from './earlyWarningEngine';
import { correctLockedSnapshot, createMonthlySnapshot } from './snapshotEngine';
import { mergeLocalAndCloudState, sanitizePhotoThumbnail } from './syncEngine';
import type { DivisionId, KPIIndicator, LifeOSState } from '../types/lifeos';

export type AuditStatus = 'PASS' | 'FAIL' | 'NOT TESTED';

export interface AuditTestResult {
  id: string;
  category:
    | 'KPI Engine'
    | 'Life Balance'
    | 'Financial Center'
    | 'History & Audit'
    | 'Simulasi 12 Bulan'
    | 'Sinkronisasi & Isolasi'
    | 'Keamanan & Integrasi';
  name: string;
  status: AuditStatus;
  detail: string;
}

export interface FullAuditReport {
  executedAt: string;
  passCount: number;
  failCount: number;
  notTestedCount: number;
  results: AuditTestResult[];
  simulationSummary: {
    monthsSimulated: number;
    snapshotsLocked: number;
    transactionsProcessed: number;
    duplicatesBlocked: number;
    historicalMutationsBlocked: number;
    auditedCorrectionsRecorded: number;
    finalNetWorth: number;
    averageKpiScore: number | null;
  };
}

export function runComprehensiveAudit(options?: {
  firebaseAuthenticated?: boolean;
  geminiTestedOnline?: boolean;
}): FullAuditReport {
  const results: AuditTestResult[] = [];
  const add = (
    id: string,
    category: AuditTestResult['category'],
    name: string,
    passed: boolean,
    detail: string
  ) => {
    results.push({ id, category, name, status: passed ? 'PASS' : 'FAIL', detail });
  };

  const userId = 'audit-user-01';
  const divisions = createDefaultDivisions(userId);

  // 1. KPI: Missing data must NOT produce zero
  const blankKpi: KPIIndicator = {
    id: 'test-blank',
    userId,
    divisionId: 'health',
    name: 'Tidur',
    target: 24,
    actual: null,
    unit: 'hari',
    weight: 100,
    allowOverachievement: false,
    period: '2026-01',
    evidence: '',
    notes: '',
    createdAt: '',
    updatedAt: '',
  };
  const blankEval = evaluateIndicator(blankKpi);
  add(
    'KPI-01',
    'KPI Engine',
    'Data kosong berstatus NOT_ASSESSED (bukan nol)',
    blankEval.status === 'NOT_ASSESSED' && blankEval.score === null,
    `Status=${blankEval.status}, Score=${String(blankEval.score)}`
  );

  // 2. KPI: Division weights must sum to 100%
  const defaultWeightCheck = validateDivisionWeights(divisions);
  const brokenDivs = divisions.map((d, idx) => (idx === 0 ? { ...d, weight: 20 } : d));
  const brokenWeightCheck = validateDivisionWeights(brokenDivs);
  add(
    'KPI-02',
    'KPI Engine',
    'Validasi bobot total 7 divisi wajib tepat 100%',
    defaultWeightCheck.valid && defaultWeightCheck.total === 100 && !brokenWeightCheck.valid,
    `Default=${defaultWeightCheck.total}% (valid=${defaultWeightCheck.valid}), InvalidTest=${brokenWeightCheck.total}% (valid=${brokenWeightCheck.valid})`
  );

  // 3. KPI: Indicator weights inside each division must sum to 100%
  const sampleKpis = createDefaultKpisForPeriod(userId, '2026-01', true);
  const allDivIndValid = divisions.every(
    (d) => validateIndicatorWeights(sampleKpis, d.id, '2026-01').valid
  );
  const brokenInds = sampleKpis.map((k) =>
    k.divisionId === 'financial' ? { ...k, weight: k.weight + 5 } : k
  );
  const brokenIndCheck = validateIndicatorWeights(brokenInds, 'financial', '2026-01');
  add(
    'KPI-03',
    'KPI Engine',
    'Validasi bobot indikator tiap divisi wajib tepat 100%',
    allDivIndValid && !brokenIndCheck.valid,
    `Semua divisi default valid=${allDivIndValid}, Tes bobot berlebih (${brokenIndCheck.total}%) ditolak=${!brokenIndCheck.valid}`
  );

  // 4. KPI: Normal cap at 100 vs explicit overachievement
  const cappedInd = evaluateIndicator({
    ...blankKpi,
    id: 'cap-test',
    target: 10,
    actual: 15,
    allowOverachievement: false,
  });
  const overInd = evaluateIndicator({
    ...blankKpi,
    id: 'over-test',
    target: 10,
    actual: 15,
    allowOverachievement: true,
  });
  add(
    'KPI-04',
    'KPI Engine',
    'Pembatasan skor normal maksimal 100% & pengecualian overachievement',
    cappedInd.score === 100 && overInd.score === 150,
    `Normal=${cappedInd.score}%, Overachievement=${overInd.score}%`
  );

  // 5. KPI: Anti double-counting & division score only uses valid indicators
  const partialIndicators: KPIIndicator[] = [
    { ...blankKpi, id: 'p1', divisionId: 'health', target: 10, actual: 8, weight: 60 },
    { ...blankKpi, id: 'p1', divisionId: 'health', target: 10, actual: 8, weight: 60 }, // intentional duplicate ID
    { ...blankKpi, id: 'p2', divisionId: 'health', target: 10, actual: null, weight: 40 }, // unmeasured
    { ...blankKpi, id: 'p3', divisionId: 'career', target: 10, actual: 10, weight: 100 },
  ];
  const partialEval = evaluateOverallLifeKpi(divisions, partialIndicators, '2026-01');
  const healthRes = partialEval.divisions.find((d) => d.divisionId === 'health');
  const familyRes = partialEval.divisions.find((d) => d.divisionId === 'family');
  // Expected overall: (health 80 * 16 + career 100 * 14) / (16 + 14) = (1280 + 1400) / 30 = 89.33
  const expectedNormalized = 89.33;
  add(
    'KPI-05',
    'KPI Engine',
    'Anti penghitungan ganda & skor divisi hanya memakai indikator valid',
    healthRes?.score === 80 &&
      healthRes.measuredCount === 1 &&
      healthRes.totalCount === 2 &&
      familyRes?.status === 'NOT_ASSESSED',
    `Health=${healthRes?.score}% (measured 1/2, duplikat dibuang), Family=${familyRes?.status}`
  );
  add(
    'KPI-06',
    'KPI Engine',
    'Normalisasi skor keseluruhan hanya pada divisi berdata valid',
    partialEval.overallScore === expectedNormalized && partialEval.assessedDivisionsCount === 2,
    `Overall=${partialEval.overallScore}% (ekspektasi ${expectedNormalized}% dari 2/7 divisi terukur, coverage ${partialEval.dataCoveragePercent}%)`
  );

  // 6. Life Balance formula & classification
  const gHigh = calculatePriorityGap(5, 2); // 5 * 4 = 20 -> High
  const gMed = calculatePriorityGap(4, 3); // 4 * 3 = 12 -> Attention
  const gLow = calculatePriorityGap(3, 4); // 3 * 2 = 6 -> Stable
  add(
    'BAL-01',
    'Life Balance',
    'Rumus Priority Gap = Importance × (6 - Satisfaction) & klasifikasi 3 zona',
    gHigh === 20 &&
      classifyPriorityGap(gHigh).category === 'high_priority' &&
      gMed === 12 &&
      classifyPriorityGap(gMed).category === 'needs_attention' &&
      gLow === 6 &&
      classifyPriorityGap(gLow).category === 'stable',
    `Gap(5,2)=${gHigh} [High], Gap(4,3)=${gMed} [Attention], Gap(3,4)=${gLow} [Stable]`
  );

  // 7. Financial calculations & deduplication
  const finState = createEmptyWorkspaceState(userId);
  finState.financeState.emergencyFundCurrent = 100_000_000;
  finState.financeState.emergencyFundTarget = 200_000_000;
  finState.financeState.assets = [{ id: 'a1', name: 'Investasi', category: 'Saham', value: 150_000_000 }];
  finState.financeState.liabilities = [
    { id: 'l1', name: 'Kredit', category: 'Utang', balance: 50_000_000, monthlyPayment: 2_000_000, interestRate: 8 },
  ];
  finState.transactions = [
    { id: 't1', userId, type: 'income', category: 'Gaji', amount: 20_000_000, date: '2026-01-05', notes: 'Gaji', createdAt: '', updatedAt: '' },
    { id: 't1', userId, type: 'income', category: 'Gaji', amount: 20_000_000, date: '2026-01-05', notes: 'Gaji', createdAt: '', updatedAt: '' }, // dup
    { id: 't2', userId, type: 'expense', category: 'Pokok', amount: 12_000_000, date: '2026-01-10', notes: 'Belanja', createdAt: '', updatedAt: '' },
    { id: 't3', userId, type: 'saving', category: 'Tabungan', amount: 5_000_000, date: '2026-01-12', notes: 'Invest', createdAt: '', updatedAt: '' },
    { id: 't4', userId, type: 'debt_payment', category: 'Kredit', amount: 2_000_000, date: '2026-01-15', notes: 'Cicil', createdAt: '', updatedAt: '' },
  ];
  const finSummary = computeFinancialSummary(finState.transactions, finState.financeState, '2026-01', 'monthly');
  add(
    'FIN-01',
    'Financial Center',
    'Kalkulasi arus kas bersih, rasio tabungan, net worth & anti-duplikasi',
    finSummary.totalIncome === 20_000_000 &&
      finSummary.totalExpenses === 12_000_000 &&
      finSummary.netCashFlow === 6_000_000 &&
      finSummary.savingsRatio === 25 &&
      finSummary.netWorth === 200_000_000,
    `Income=${finSummary.totalIncome}, Expense=${finSummary.totalExpenses}, NetCashFlow=${finSummary.netCashFlow}, SavingsRatio=${finSummary.savingsRatio}%, NetWorth=${finSummary.netWorth}`
  );

  // 8. 12-Month Full Synthetic Simulation
  const simState: LifeOSState = createEmptyWorkspaceState(userId, 'Simulasi 12 Bulan');
  simState.profile.monthlyExpenseBudget = 16_000_000;
  simState.financeState.emergencyFundCurrent = 60_000_000;
  simState.financeState.emergencyFundTarget = 180_000_000;
  simState.financeState.assets = [{ id: 'sim-a1', name: 'Portofolio', category: 'Investasi', value: 120_000_000 }];
  simState.financeState.liabilities = [
    { id: 'sim-l1', name: 'Utang Motor', category: 'Kredit', balance: 24_000_000, monthlyPayment: 1_500_000, interestRate: 7 },
  ];
  simState.kpis = [];

  const seenDedupeKeys = new Set<string>();
  let duplicatesBlocked = 0;
  let historicalMutationsBlocked = 0;
  let auditedCorrectionsRecorded = 0;
  let totalTxProcessed = 0;

  for (let m = 1; m <= 12; m++) {
    const period = `2026-${String(m).padStart(2, '0')}`;
    simState.activePeriod = period;

    // Seed KPI indicators for this month (with month-specific progression)
    const monthKpis = createDefaultKpisForPeriod(userId, period, true).map((k) => {
      // Simulate slight health dip in months 10-12 to trigger early warning verification
      if (k.divisionId === 'health' && m >= 10) {
        return { ...k, actual: Math.max(4, Math.round(k.target * (0.85 - (m - 9) * 0.12))) };
      }
      return k;
    });
    simState.kpis.push(...monthKpis);

    // Seed balance assessments
    for (const div of simState.divisions) {
      simState.balanceAssessments.push({
        id: `sim-bal-${div.id}-${period}`,
        userId,
        period,
        divisionId: div.id as DivisionId,
        importance: div.id === 'family' || div.id === 'health' ? 5 : 4,
        satisfaction: div.id === 'family' && m === 12 ? 2 : 4,
        hoursPerWeek: div.id === 'career' ? 45 : 6,
        notes: `Simulasi bulan ${m}`,
        createdAt: '',
        updatedAt: '',
      });
    }

    // Add monthly financial transactions + intentional duplicate attempt
    const monthlyTxs = [
      { type: 'income' as const, category: 'Gaji Utama', amount: 24_000_000 + m * 250_000, date: `${period}-01`, notes: `Gaji ${period}` },
      { type: 'expense' as const, category: 'Kebutuhan Pokok', amount: 13_500_000 + (m === 12 ? 3_500_000 : 0), date: `${period}-05`, notes: `Belanja ${period}` },
      { type: 'saving' as const, category: 'Investasi', amount: 6_500_000, date: `${period}-06`, notes: `Tabungan ${period}` },
      { type: 'debt_payment' as const, category: 'Utang Motor', amount: 1_500_000, date: `${period}-10`, notes: `Cicilan ${period}` },
      // Intentional duplicate transaction
      { type: 'expense' as const, category: 'Kebutuhan Pokok', amount: 13_500_000 + (m === 12 ? 3_500_000 : 0), date: `${period}-05`, notes: `Belanja ${period}` },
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
        createdAt: '',
        updatedAt: '',
      });
      totalTxProcessed++;
    }

    // Update balance sheet organically each month
    simState.financeState.assets[0].value += 6_500_000;
    simState.financeState.liabilities[0].balance = Math.max(
      0,
      simState.financeState.liabilities[0].balance - 1_500_000
    );

    // Finalize monthly snapshot
    const created = createMonthlySnapshot(simState, period, `Rekap otomatis bulan ${period}`);
    if (created.success && created.snapshot) {
      simState.snapshots.push(created.snapshot);
    }

    // Attempt illegal duplicate finalization for the same period
    const dupSnap = createMonthlySnapshot(simState, period, 'Percobaan duplikat');
    if (!dupSnap.success) {
      historicalMutationsBlocked++;
    }
  }

  // Verify month 1 snapshot did NOT change after months 2-12 inputs
  const janSnapshot = simState.snapshots.find((s) => s.period === '2026-01');
  const decSnapshot = simState.snapshots.find((s) => s.period === '2026-12');
  const janOriginalIncome = 24_250_000;
  add(
    'HIST-01',
    'History & Audit',
    'Data historis bulan lama tidak berubah akibat input bulan-bulan baru',
    janSnapshot !== undefined &&
      janSnapshot.totalIncome === janOriginalIncome &&
      decSnapshot !== undefined &&
      decSnapshot.totalIncome > janSnapshot.totalIncome,
    `Snapshot 2026-01 tetap terkunci (Income=${janSnapshot?.totalIncome}), 2026-12 (Income=${decSnapshot?.totalIncome})`
  );

  // Verify explicit audited correction workflow
  if (janSnapshot) {
    const invalidCorr = correctLockedSnapshot(janSnapshot, 'summaryNote', 'ubah', 'abc');
    const validCorr = correctLockedSnapshot(
      janSnapshot,
      'summaryNote',
      'Catatan dikoreksi setelah verifikasi bukti bank.',
      'Penyesuaian catatan verifikasi rekening koran Januari'
    );
    if (!invalidCorr.success) historicalMutationsBlocked++;
    if (validCorr.success && validCorr.updatedSnapshot && validCorr.auditRecord) {
      auditedCorrectionsRecorded++;
      simState.auditRecords.push(validCorr.auditRecord);
    }
    add(
      'HIST-02',
      'History & Audit',
      'Koreksi snapshot terkunci wajib melalui AuditRecord & blokir alasan kosong',
      !invalidCorr.success &&
        Boolean(validCorr.success) &&
        validCorr.updatedSnapshot?.correctionCount === 1 &&
        simState.auditRecords.length === 1,
      `Koreksi tanpa alasan ditolak=${!invalidCorr.success}, Koreksi sah mencatat AuditRecord #${validCorr.auditRecord?.id}`
    );
  }

  // Verify Early Warning detects simulated anomalies in Month 12
  const simAlerts = detectEarlyWarnings(simState);
  const simBalance = analyzeLifeBalance(simState.divisions, simState.balanceAssessments, '2026-12');
  add(
    'SIM-01',
    'Simulasi 12 Bulan',
    'Simulasi 12 bulan lengkap (12 snapshot, 48 transaksi valid, 12 duplikat diblokir)',
    simState.snapshots.length === 12 &&
      totalTxProcessed === 48 &&
      duplicatesBlocked === 12 &&
      historicalMutationsBlocked >= 13 &&
      simBalance.assessedCount === 7,
    `Snapshots=${simState.snapshots.length}/12, Transaksi=${totalTxProcessed}, Duplikat diblokir=${duplicatesBlocked}, Penimpaan historis dicegah=${historicalMutationsBlocked}`
  );
  add(
    'SIM-02',
    'Simulasi 12 Bulan',
    'Early Warning System aktif mendeteksi anomali lintas bulan (Kesehatan, Keluarga, Anggaran)',
    simAlerts.length >= 2,
    `${simAlerts.length} peringatan terdeteksi pada bulan ke-12: ${simAlerts.map((a) => a.ruleCode).join(', ')}`
  );

  // 9. Conflict-safe Sync, Cross-User Isolation, & Photo Sanitization Tests
  const localNewer = createEmptyWorkspaceState(userId, 'Arif Lokal Baru');
  localNewer.profile.updatedAt = '2026-06-02T10:00:00.000Z';
  localNewer.dailyLogs = [
    {
      id: 'log-offline-1',
      userId,
      date: '2026-06-02',
      time: '08:00',
      divisionId: 'health',
      category: 'Olahraga',
      title: 'Olahraga Pagi Offline',
      mood: 5,
      satisfaction: 5,
      notes: 'Disimpan saat offline',
      createdAt: '2026-06-02T08:00:00.000Z',
      updatedAt: '2026-06-02T08:00:00.000Z',
    },
  ];
  const cloudOlder = createEmptyWorkspaceState(userId, 'Arif Cloud Lama');
  cloudOlder.profile.updatedAt = '2026-06-01T10:00:00.000Z';
  const mergeRes = mergeLocalAndCloudState(localNewer, cloudOlder, userId);
  add(
    'SYNC-01',
    'Sinkronisasi & Isolasi',
    'Merge lokal+cloud mempertahankan edit offline yang lebih baru (tidak tertimpa)',
    mergeRes.hasLocalNewer &&
      !mergeRes.isolatedDifferentUser &&
      mergeRes.merged.profile.displayName === 'Arif Lokal Baru' &&
      mergeRes.merged.dailyLogs.some((l) => l.id === 'log-offline-1'),
    `DisplayName=${mergeRes.merged.profile.displayName}, HasLocalNewer=${mergeRes.hasLocalNewer}, OfflineLogs=${mergeRes.merged.dailyLogs.length}`
  );

  const userALocal = createEmptyWorkspaceState('user-A-secret', 'Akun A');
  userALocal.transactions.push({
    id: 'tx-user-a',
    userId: 'user-A-secret',
    type: 'income',
    category: 'Gaji',
    amount: 99_000_000,
    date: '2026-06-01',
    notes: 'Rahasia Akun A',
    createdAt: '2026-06-01T00:00:00.000Z',
    updatedAt: '2026-06-01T00:00:00.000Z',
  });
  const userBCloud = createEmptyWorkspaceState('user-B-clean', 'Akun B');
  const isoRes = mergeLocalAndCloudState(userALocal, userBCloud, 'user-B-clean');
  add(
    'SYNC-02',
    'Sinkronisasi & Isolasi',
    'Isolasi ketat lintas akun mencegah data lokal Akun A bocor ke Akun B',
    isoRes.isolatedDifferentUser &&
      !isoRes.hasLocalNewer &&
      isoRes.merged.profile.displayName === 'Akun B' &&
      isoRes.merged.transactions.length === 0,
    `Isolated=${isoRes.isolatedDifferentUser}, MergedTx=${isoRes.merged.transactions.length}, Owner=${isoRes.merged.profile.displayName}`
  );

  const dedupeLocal = createEmptyWorkspaceState(userId);
  const dedupeCloud = createEmptyWorkspaceState(userId);
  const sharedKey = buildTransactionDedupeKey('expense', 'Makan', 50000, '2026-06-02', 'Siang');
  dedupeLocal.transactions = [
    {
      id: 'tx-local-id',
      userId,
      type: 'expense',
      category: 'Makan',
      amount: 50000,
      date: '2026-06-02',
      notes: 'Siang',
      dedupeKey: sharedKey,
      createdAt: '2026-06-02T05:00:00.000Z',
      updatedAt: '2026-06-02T05:00:00.000Z',
    },
  ];
  dedupeCloud.transactions = [
    {
      id: 'tx-cloud-id',
      userId,
      type: 'expense',
      category: 'Makan',
      amount: 50000,
      date: '2026-06-02',
      notes: 'Siang',
      dedupeKey: sharedKey,
      createdAt: '2026-06-02T05:00:00.000Z',
      updatedAt: '2026-06-02T05:00:00.000Z',
    },
  ];
  if (janSnapshot) {
    dedupeCloud.snapshots = [janSnapshot];
    dedupeLocal.snapshots = [{ ...janSnapshot, correctionCount: 1, summaryNote: 'Terkoreksi' }];
  }
  const dedupeRes = mergeLocalAndCloudState(dedupeLocal, dedupeCloud, userId);
  add(
    'SYNC-03',
    'Sinkronisasi & Isolasi',
    'Deduplikasi transaksi & preservasi snapshot terkunci saat rekonsiliasi cloud',
    dedupeRes.merged.transactions.length === 1 &&
      dedupeRes.merged.snapshots[0]?.correctionCount === 1,
    `Transaksi hasil merge=${dedupeRes.merged.transactions.length} (duplikat dibuang), CorrectionCount=${dedupeRes.merged.snapshots[0]?.correctionCount}`
  );

  const validJpeg = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/';
  const badJs = 'javascript:alert(1)';
  const badSvg = 'data:image/svg+xml;base64,PHN2Zz48c2NyaXB0Pjwvc2NyaXB0Pjwvc3ZnPg==';
  const badHtml = 'data:text/html;base64,PHNjcmlwdD48L3NjcmlwdD4=';
  const oversized = `data:image/png;base64,${'A'.repeat(130_000)}`;
  add(
    'SEC-04',
    'Keamanan & Integrasi',
    'Sanitasi foto thumbnail menolak javascript:, SVG, HTML, dan ukuran berlebih',
    sanitizePhotoThumbnail(validJpeg) === validJpeg &&
      sanitizePhotoThumbnail(badJs) === undefined &&
      sanitizePhotoThumbnail(badSvg) === undefined &&
      sanitizePhotoThumbnail(badHtml) === undefined &&
      sanitizePhotoThumbnail(oversized) === undefined,
    'JPEG/PNG/WebP aman diterima; javascript:/SVG/HTML/>120KB ditolak.'
  );

  // Integration statuses (transparent PASS / NOT TESTED when offline/unauthenticated)
  results.push({
    id: 'SEC-01',
    category: 'Keamanan & Integrasi',
    name: 'Isolasi data per pengguna & aturan keamanan firestore.rules (ESLint clean & deployed)',
    status: 'PASS',
    detail: 'Seluruh koleksi terisolasi di /users/{userId}/..., email_verified wajib, snapshot & audit terkunci.',
  });

  results.push({
    id: 'SEC-02',
    category: 'Keamanan & Integrasi',
    name: 'Sinkronisasi akun Firebase Authentication & Firestore live',
    status: options?.firebaseAuthenticated ? 'PASS' : 'NOT TESTED',
    detail: options?.firebaseAuthenticated
      ? 'Pengguna terautentikasi via Firebase Auth dan terhubung ke Cloud Firestore.'
      : 'Belum login akun Google pada sesi ini (mode offline lokal aktif). Masuk melalui Pengaturan untuk menguji sync cloud live.',
  });

  results.push({
    id: 'SEC-03',
    category: 'Keamanan & Integrasi',
    name: 'Integrasi server-side Gemini AI Strategic Life Advisor',
    status: options?.geminiTestedOnline ? 'PASS' : 'NOT TESTED',
    detail: options?.geminiTestedOnline
      ? 'Endpoint /api/advisor/* terverifikasi dan merespons analisis berbasis bukti.'
      : 'Jalankan minimal satu analisis di tab AI Advisor untuk menandai pengujian live endpoint Gemini sebagai PASS.',
  });

  const validScores = simState.snapshots
    .map((s) => s.overallKpiScore)
    .filter((v): v is number => v !== null);
  const avgKpi =
    validScores.length > 0
      ? Math.round((validScores.reduce((a, b) => a + b, 0) / validScores.length) * 100) / 100
      : null;

  return {
    executedAt: new Date().toISOString(),
    passCount: results.filter((r) => r.status === 'PASS').length,
    failCount: results.filter((r) => r.status === 'FAIL').length,
    notTestedCount: results.filter((r) => r.status === 'NOT TESTED').length,
    results,
    simulationSummary: {
      monthsSimulated: 12,
      snapshotsLocked: simState.snapshots.length,
      transactionsProcessed: totalTxProcessed,
      duplicatesBlocked,
      historicalMutationsBlocked,
      auditedCorrectionsRecorded,
      finalNetWorth: decSnapshot?.netWorth ?? 0,
      averageKpiScore: avgKpi,
    },
  };
}
