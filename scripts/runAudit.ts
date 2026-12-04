import fs from 'fs';
import path from 'path';
import { runComprehensiveAudit, type AuditTestResult } from '../src/engines/auditEngine';
import {
  evaluateAuthAccess,
  extractSafeAuthErrorDiagnostics,
  mapFirebaseAuthError,
  resolveApiUrl,
  resolveSafeRedirectTab,
  validateEmail,
  validatePasswordStrength,
  validateProductionApiBaseUrl,
  validateRegistrationInput,
} from '../src/engines/authPolicy';
import {
  AdvisorRateLimiter,
  validateAdvisorAnalyzeResponse,
  validateAdvisorChatResponse,
  validateAnalyzeRequest,
  validateChatRequest,
  verifyFirebaseBearerToken,
} from '../src/server/advisorSecurity';

async function runAuthAndAndroidSecurityTests(): Promise<AuditTestResult[]> {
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

  // AUTH-POLICY-01: Email, password policy, and registration input validation
  const weakPwd = validatePasswordStrength('123456');
  const strongPwd = validatePasswordStrength('Lifora2026!');
  const badReg = validateRegistrationInput({
    displayName: 'A',
    email: 'bukan-email',
    password: 'weak',
    confirmPassword: 'different',
    acceptedPolicies: false,
  });
  const goodReg = validateRegistrationInput({
    displayName: 'Arif Pratama',
    email: 'arif@example.com',
    password: 'Lifora2026!',
    confirmPassword: 'Lifora2026!',
    acceptedPolicies: true,
  });
  push(
    'AUTH-POLICY-01',
    'Validasi format email, kekuatan password & formulir registrasi LIFORA',
    !validateEmail('bad@') &&
      validateEmail('arif@example.com') &&
      !weakPwd.valid &&
      strongPwd.valid &&
      !badReg.valid &&
      goodReg.valid,
    `WeakPwdValid=${weakPwd.valid}, StrongPwd=${strongPwd.label}, GoodRegValid=${goodReg.valid}`
  );

  // AUTH-GUARD-01 (AUTH-10 & AUTH-11): Mandatory login & verified email guard
  const loadingState = evaluateAuthAccess(null, false);
  const unauthState = evaluateAuthAccess(null, true);
  const unverifiedState = evaluateAuthAccess(
    { uid: 'u-1', email: 'a@b.com', emailVerified: false },
    true
  );
  const verifiedState = evaluateAuthAccess(
    { uid: 'u-1', email: 'a@b.com', emailVerified: true },
    true
  );
  push(
    'AUTH-GUARD-01',
    'Auth Guard menolak akses tanpa login (AUTH-10) & email belum terverifikasi (AUTH-11)',
    loadingState === 'loading' &&
      unauthState === 'unauthenticated' &&
      unverifiedState === 'unverified_email' &&
      verifiedState === 'authenticated',
    `Loading=${loadingState}, Unauth=${unauthState}, Unverified=${unverifiedState}, Verified=${verifiedState}`
  );

  // AUTH-REDIRECT-01: Safe deep link restoration & open-redirect rejection
  const safePath = resolveSafeRedirectTab('/keuangan');
  const safeQuery = resolveSafeRedirectTab('/', '?tab=advisor');
  const blockedExternal = resolveSafeRedirectTab('https://evil.example/steal');
  const blockedJs = resolveSafeRedirectTab('javascript:alert(1)');
  push(
    'AUTH-REDIRECT-01',
    'Deep-link guard mengembalikan tab aman & memblokir open redirect / javascript:',
    safePath === 'keuangan' &&
      safeQuery === 'advisor' &&
      blockedExternal === 'beranda' &&
      blockedJs === 'beranda',
    `Path=/keuangan->${safePath}, Query=advisor->${safeQuery}, External->${blockedExternal}`
  );

  // AUTH-ERROR-01: Friendly Bahasa Indonesia Firebase Auth error mapping
  const wrongPwdMsg = mapFirebaseAuthError({ code: 'auth/wrong-password' });
  const dupEmailMsg = mapFirebaseAuthError({ code: 'auth/email-already-in-use' });
  const notFoundMsg = mapFirebaseAuthError({ code: 'auth/user-not-found' });
  push(
    'AUTH-ERROR-01',
    'Pemetaan error Firebase Auth menampilkan pesan aman Bahasa Indonesia tanpa bocoran internal',
    wrongPwdMsg.includes('password') &&
      dupEmailMsg.includes('sudah terdaftar') &&
      notFoundMsg.includes('belum terdaftar'),
    'Error codes auth/wrong-password, auth/email-already-in-use, dan auth/user-not-found dipetakan aman.'
  );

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

  // ANDROID-CFG-01 (PLAY-03 & PLAY-07): Static audit of Android Gradle, Manifest, Network Security & Capacitor config
  const root = process.cwd();
  const capCfg = JSON.parse(fs.readFileSync(path.join(root, 'capacitor.config.json'), 'utf8'));
  const varsGradle = fs.readFileSync(path.join(root, 'android/variables.gradle'), 'utf8');
  const appGradle = fs.readFileSync(path.join(root, 'android/app/build.gradle'), 'utf8');
  const manifest = fs.readFileSync(
    path.join(root, 'android/app/src/main/AndroidManifest.xml'),
    'utf8'
  );
  const netSec = fs.readFileSync(
    path.join(root, 'android/app/src/main/res/xml/network_security_config.xml'),
    'utf8'
  );
  const perms = [...manifest.matchAll(/uses-permission\s+android:name="([^"]+)"/g)].map(
    (m) => m[1]
  );
  const onlyAllowedPerms =
    perms.length === 2 &&
    perms.includes('android.permission.INTERNET') &&
    perms.includes('android.permission.ACCESS_NETWORK_STATE');

  push(
    'ANDROID-CFG-01',
    'Konfigurasi Android Capacitor (com.lifora.app, targetSdk 36, HTTPS ketat, permission minimal)',
    capCfg.appId === 'com.lifora.app' &&
      capCfg.appName === 'LIFORA' &&
      varsGradle.includes('targetSdkVersion = 36') &&
      varsGradle.includes('compileSdkVersion = 36') &&
      appGradle.includes('applicationId "com.lifora.app"') &&
      manifest.includes('android:allowBackup="false"') &&
      manifest.includes('android:usesCleartextTraffic="false"') &&
      manifest.includes('android:windowSoftInputMode="adjustResize"') &&
      netSec.includes('cleartextTrafficPermitted="false"') &&
      onlyAllowedPerms,
    `Package=${capCfg.appId}, TargetSDK=36, Permissions=${perms.join(', ')}, HTTPSOnly=true, AllowBackup=false`
  );

  // AUTH-DIAG-01: Safe diagnostic extraction redacts tokens/keys & maps Android Credential Manager errors
  const fakeJwt = 'eyJhbGciOiJSUzI1NiJ9.eyJzdWIiOiIxMjM0NSJ9.signature123';
  const safeDiag = extractSafeAuthErrorDiagnostics({
    code: 'auth/invalid-credential',
    message: `Token gagal: ${fakeJwt}`,
    customData: {
      appName: '[DEFAULT]',
      email: 'user@example.com',
      idToken: fakeJwt,
      accessToken: 'ya29.secret',
      privateKey: '-----BEGIN PRIVATE KEY-----',
    },
  });
  const nativeCancelMsg = mapFirebaseAuthError(new Error('Google Sign-In failed: User canceled the request'));
  const nativeShaMsg = mapFirebaseAuthError(new Error('Google Sign-In failed: No credentials available'));
  const serializedDiag = JSON.stringify(safeDiag);
  push(
    'AUTH-DIAG-01',
    'Logging diagnostik auth aman (mencatat code/message/customData aman & menyensor seluruh token/private key)',
    safeDiag.code === 'auth/invalid-credential' &&
      safeDiag.message.includes('[REDACTED_JWT]') &&
      !serializedDiag.includes(fakeJwt) &&
      !serializedDiag.includes('ya29.secret') &&
      !serializedDiag.includes('PRIVATE KEY') &&
      safeDiag.customData?.appName === '[DEFAULT]' &&
      nativeCancelMsg.includes('dibatalkan') &&
      nativeShaMsg.includes('SHA-1'),
    `Code=${safeDiag.code}, JwtRedacted=${!serializedDiag.includes(fakeJwt)}, SafeKeys=${Object.keys(safeDiag.customData || {}).join(',')}`
  );

  // ANDROID-RES-01: Verify zero duplicate Android resources across values/, drawable/, mipmap/, xml/
  const resRoot = path.join(root, 'android/app/src/main/res');
  const walkRes = (dir: string): string[] => {
    const out: string[] = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) out.push(...walkRes(full));
      else out.push(full);
    }
    return out;
  };
  const resFiles = walkRes(resRoot);
  const valueKeys = new Map<string, string[]>();
  const fileKeys = new Map<string, string[]>();
  for (const full of resFiles) {
    const rel = path.relative(resRoot, full);
    const folder = rel.split(path.sep)[0];
    if (folder.startsWith('values') && full.endsWith('.xml')) {
      const xml = fs.readFileSync(full, 'utf8');
      for (const m of xml.matchAll(
        /<(color|string|style|dimen|bool|integer|array|attr)\s+name="([^"]+)"/g
      )) {
        const key = `${folder}/${m[1]}/${m[2]}`;
        valueKeys.set(key, [...(valueKeys.get(key) || []), rel]);
      }
    } else if (!folder.startsWith('values')) {
      const base = path.basename(full, path.extname(full));
      const key = `${folder}/${base}`;
      fileKeys.set(key, [...(fileKeys.get(key) || []), rel]);
    }
  }
  const duplicateValues = [...valueKeys.entries()].filter(([, locs]) => locs.length > 1);
  const duplicateFiles = [...fileKeys.entries()].filter(([, locs]) => locs.length > 1);
  const colorsXml = fs.readFileSync(path.join(resRoot, 'values/colors.xml'), 'utf8');
  const hasRequiredColors =
    colorsXml.includes('name="colorPrimary"') &&
    colorsXml.includes('name="colorPrimaryDark"') &&
    colorsXml.includes('name="colorAccent"') &&
    colorsXml.includes('name="ic_launcher_background"');
  push(
    'ANDROID-RES-01',
    'Tidak ada duplikasi resource Android (values, drawable, mipmap, xml) & warna tema LIFORA lengkap',
    duplicateValues.length === 0 && duplicateFiles.length === 0 && hasRequiredColors,
    `DuplicateValues=${duplicateValues.length}, DuplicateFiles=${duplicateFiles.length}, RequiredColors=${hasRequiredColors}`
  );

  // DEPLOY-CFG-01: Production HTTPS API URL resolution & developer localhost blocking
  const prodValid = validateProductionApiBaseUrl('https://lifora-prod.asia-east1.run.app/');
  const httpBlocked = !validateProductionApiBaseUrl('http://lifora-prod.asia-east1.run.app').ok;
  const localhostBlocked = !validateProductionApiBaseUrl('https://localhost:3000').ok;
  const loopbackBlocked = !validateProductionApiBaseUrl('https://127.0.0.1:8080').ok;
  const webSameOrigin = resolveApiUrl('/api/advisor/chat', {
    overrideBaseUrl: '',
    overrideIsNative: false,
  });
  const nativeResolved = resolveApiUrl('/api/advisor/analyze', {
    overrideBaseUrl: 'https://lifora-prod.asia-east1.run.app/',
    overrideIsNative: true,
  });
  let nativeMissingBlocked = false;
  try {
    resolveApiUrl('/api/advisor/chat', { overrideBaseUrl: '', overrideIsNative: true });
  } catch {
    nativeMissingBlocked = true;
  }
  push(
    'DEPLOY-CFG-01',
    'Validasi VITE_API_BASE_URL produksi (wajib HTTPS Cloud Run, blokir localhost/HTTP, wajib ada di Android native)',
    prodValid.ok &&
      prodValid.origin === 'https://lifora-prod.asia-east1.run.app' &&
      httpBlocked &&
      localhostBlocked &&
      loopbackBlocked &&
      webSameOrigin === '/api/advisor/chat' &&
      nativeResolved === 'https://lifora-prod.asia-east1.run.app/api/advisor/analyze' &&
      nativeMissingBlocked,
    `WebSameOrigin=${webSameOrigin}, NativeResolved=${nativeResolved}, HttpBlocked=${httpBlocked}, LocalhostBlocked=${localhostBlocked}, NativeMissingBlocked=${nativeMissingBlocked}`
  );

  // ANDROID-ENV-01: GitHub Actions workflow & cap:sync strictly require valid HTTPS VITE_API_BASE_URL for ALL Android builds (Debug & Release)
  const workflowYml = fs.readFileSync(
    path.join(root, '.github/workflows/android-release.yml'),
    'utf8'
  );
  const pkgJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
  const { validateAndroidBackendUrl } = await import('./verifyAndroidBackendEnv.mjs');
  const envEmptyBlocked = !validateAndroidBackendUrl('').ok;
  const envHttpBlocked = !validateAndroidBackendUrl('http://lifora-prod.asia-east1.run.app').ok;
  const envLocalhostBlocked = !validateAndroidBackendUrl('https://localhost:3000').ok;
  const envLoopbackBlocked = !validateAndroidBackendUrl('https://127.0.0.1').ok;
  const envEmuLoopbackBlocked = !validateAndroidBackendUrl('https://10.0.2.2').ok;
  const envInvalidHostBlocked = !validateAndroidBackendUrl('https://invalidhost').ok;
  const envValidCloudRun = validateAndroidBackendUrl('https://lifora-prod-xyz.a.run.app/');
  const workflowUnconditionalPreBuild =
    workflowYml.includes('node scripts/verifyAndroidBackendEnv.mjs --pre-build') &&
    !workflowYml.includes('if [ "${BUILD_RELEASE}" = "true" ]; then\n            if [ -z "${VITE_API_BASE_URL}"');
  const capSyncProtected =
    typeof pkgJson.scripts?.['cap:sync'] === 'string' &&
    pkgJson.scripts['cap:sync'].includes('--pre-build') &&
    pkgJson.scripts['cap:sync'].includes('--post-sync');

  push(
    'ANDROID-ENV-01',
    'Workflow Android & cap:sync mewajibkan VITE_API_BASE_URL HTTPS non-localhost untuk SEMUA build Android (Debug & Release)',
    envEmptyBlocked &&
      envHttpBlocked &&
      envLocalhostBlocked &&
      envLoopbackBlocked &&
      envEmuLoopbackBlocked &&
      envInvalidHostBlocked &&
      envValidCloudRun.ok &&
      envValidCloudRun.origin === 'https://lifora-prod-xyz.a.run.app' &&
      workflowUnconditionalPreBuild &&
      capSyncProtected,
    `EmptyBlocked=${envEmptyBlocked}, HttpBlocked=${envHttpBlocked}, LoopbacksBlocked=${envLocalhostBlocked && envLoopbackBlocked && envEmuLoopbackBlocked}, WorkflowEnforced=${workflowUnconditionalPreBuild}, CapSyncProtected=${capSyncProtected}`
  );

  return results;
}

async function main() {
  const report = runComprehensiveAudit({
    firebaseAuthenticated: false,
    geminiTestedOnline: false,
  });
  const extraResults = await runAuthAndAndroidSecurityTests();
  const allResults = [...report.results, ...extraResults];
  const passCount = allResults.filter((r) => r.status === 'PASS').length;
  const failCount = allResults.filter((r) => r.status === 'FAIL').length;
  const notTestedCount = allResults.filter((r) => r.status === 'NOT TESTED').length;

  console.log('==============================================================');
  console.log('  LIFORA — COMPREHENSIVE AUDIT, AUTH, ANDROID & SECURITY SUITE');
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
