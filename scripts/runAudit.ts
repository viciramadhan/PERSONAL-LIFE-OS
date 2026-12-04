import { runComprehensiveAudit, type AuditTestResult } from '../src/engines/auditEngine';
import {
  AdvisorRateLimiter,
  validateAdvisorAnalyzeResponse,
  validateAdvisorChatResponse,
  validateAnalyzeRequest,
  validateChatRequest,
  verifyFirebaseBearerToken,
} from '../src/server/advisorSecurity';

async function runServerSecurityTests(): Promise<AuditTestResult[]> {
  const results: AuditTestResult[] = [];
  const push = (id: string, name: string, passed: boolean, detail: string) => {
    results.push({
      id,
      category: 'Keamanan & Integrasi',
      name,
      status: passed ? 'PASS' : 'FAIL',
      detail,
    });
  };

  // API-AUTH-01: Missing and malformed Bearer tokens rejected with 401
  const missingAuth = await verifyFirebaseBearerToken(undefined);
  const malformedAuth = await verifyFirebaseBearerToken('Bearer invalid-token');
  const oversizedToken = await verifyFirebaseBearerToken(
    `Bearer ${'a'.repeat(3000)}.${'b'.repeat(3000)}.${'c'.repeat(3000)}`
  );
  push(
    'API-AUTH-01',
    'Verifikasi header Authorization Bearer menolak permintaan tanpa token atau format tidak sah (401)',
    !missingAuth.ok &&
      missingAuth.status === 401 &&
      !malformedAuth.ok &&
      malformedAuth.status === 401 &&
      !oversizedToken.ok &&
      oversizedToken.status === 401,
    `Missing=${missingAuth.status}, Malformed=${malformedAuth.status}, Oversized=${oversizedToken.status}`
  );

  // API-RATE-01: Sliding-window rate limiter enforces burst & daily caps
  const limiter = new AdvisorRateLimiter(3, 5);
  const t0 = 1_700_000_000_000;
  const r1 = limiter.checkAndConsume('uid:test', t0);
  const r2 = limiter.checkAndConsume('uid:test', t0 + 100);
  const r3 = limiter.checkAndConsume('uid:test', t0 + 200);
  const r4Blocked = limiter.checkAndConsume('uid:test', t0 + 300);
  const r5AfterMinute = limiter.checkAndConsume('uid:test', t0 + 61_000);
  const r6AfterMinute = limiter.checkAndConsume('uid:test', t0 + 61_100);
  const r7DailyBlocked = limiter.checkAndConsume('uid:test', t0 + 61_200);
  push(
    'API-RATE-01',
    'Rate limiter AI Advisor membatasi burst per menit & kuota harian per pengguna',
    r1.allowed &&
      r2.allowed &&
      r3.allowed &&
      !r4Blocked.allowed &&
      (r4Blocked.retryAfterSec ?? 0) >= 1 &&
      r5AfterMinute.allowed &&
      r6AfterMinute.allowed &&
      !r7DailyBlocked.allowed,
    `Burst ke-4 ditolak (retryAfter=${r4Blocked.retryAfterSec}s), Kuota harian ke-6 ditolak=${!r7DailyBlocked.allowed}`
  );

  // API-VAL-01: Input validation for chat and analyze endpoints
  const emptyChat = validateChatRequest({ message: '   ' });
  const hugeChat = validateChatRequest({ message: 'x'.repeat(1600) });
  const oversizedContext = validateChatRequest({
    message: 'Ringkas kondisi saya',
    contextSnapshot: { blob: 'z'.repeat(50_000) },
  });
  const validChat = validateChatRequest({
    message: 'Bagaimana kondisi tabungan saya?',
    history: [{ role: 'user', content: 'Halo' }],
    contextSnapshot: { activePeriod: '2026-06' },
  });
  const badMode = validateAnalyzeRequest({
    mode: 'drop_table_mode',
    contextSnapshot: { activePeriod: '2026-06' },
  });
  const validAnalyze = validateAnalyzeRequest({
    mode: 'monthly_review',
    contextSnapshot: { activePeriod: '2026-06' },
  });
  push(
    'API-VAL-01',
    'Validasi payload AI Advisor menolak pesan kosong, teks >1500 karakter, konteks >45KB & mode ilegal',
    !emptyChat.ok &&
      !hugeChat.ok &&
      !oversizedContext.ok &&
      validChat.ok &&
      !badMode.ok &&
      validAnalyze.ok,
    'Payload valid lolos; pesan kosong, pesan berlebih, konteks >45KB, dan mode asing ditolak.'
  );

  // API-OUT-01: Model output validation rejects malformed/empty responses and sanitizes valid JSON
  let emptyReplyRejected = false;
  try {
    validateAdvisorChatResponse({ reply: '   ' });
  } catch {
    emptyReplyRejected = true;
  }
  let emptySummaryRejected = false;
  try {
    validateAdvisorAnalyzeResponse({ title: 'Test', summary: '' });
  } catch {
    emptySummaryRejected = true;
  }
  const cleanChatOut = validateAdvisorChatResponse({
    reply: 'Kondisi keuangan stabil.',
    structuredItems: [
      {
        title: 'Tambah dana darurat',
        supportingData: 'Dana darurat 45%',
        reasoning: 'Masih di bawah 6 bulan',
        assumptions: 'Pengeluaran tetap',
        confidenceLevel: 'high',
        suggestedAction: 'Sisihkan 10% gaji bulan ini',
      },
    ],
  });
  const cleanAnalyzeOut = validateAdvisorAnalyzeResponse({
    title: 'Ulasan Bulanan',
    summary: 'Keseimbangan hidup membaik.',
    confidenceLevel: 'medium',
    facts: ['KPI 82%'],
    items: [],
  });
  push(
    'API-OUT-01',
    'Validasi output AI Advisor menolak JSON kosong/rusak dan menyaring struktur rekomendasi',
    emptyReplyRejected &&
      emptySummaryRejected &&
      cleanChatOut.reply === 'Kondisi keuangan stabil.' &&
      cleanChatOut.structuredItems.length === 1 &&
      cleanAnalyzeOut.facts.length === 1,
    `EmptyReplyRejected=${emptyReplyRejected}, EmptySummaryRejected=${emptySummaryRejected}, CleanItems=${cleanChatOut.structuredItems.length}`
  );

  return results;
}

async function main() {
  const report = runComprehensiveAudit({
    firebaseAuthenticated: false,
    geminiTestedOnline: false,
  });
  const serverResults = await runServerSecurityTests();
  const allResults = [...report.results, ...serverResults];
  const passCount = allResults.filter((r) => r.status === 'PASS').length;
  const failCount = allResults.filter((r) => r.status === 'FAIL').length;
  const notTestedCount = allResults.filter((r) => r.status === 'NOT TESTED').length;

  console.log('==============================================================');
  console.log('  LIFORA — COMPREHENSIVE AUDIT, SECURITY & 12-MONTH SIMULATION');
  console.log('==============================================================');
  console.log(`Executed At : ${report.executedAt}`);
  console.log(
    `Summary     : ${passCount} PASS | ${failCount} FAIL | ${notTestedCount} NOT TESTED`
  );
  console.log('--------------------------------------------------------------');
  for (const r of allResults) {
    console.log(`[${r.status.padEnd(10)}] ${r.id} (${r.category}) — ${r.name}`);
    console.log(`             ${r.detail}`);
  }
  console.log('--------------------------------------------------------------');
  console.log('12-Month Simulation Metrics:', JSON.stringify(report.simulationSummary, null, 2));
  console.log('==============================================================');

  if (failCount > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('Audit script failed:', err);
  process.exit(1);
});
