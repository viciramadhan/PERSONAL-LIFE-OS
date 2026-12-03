import React, { useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Database,
  Download,
  LogIn,
  LogOut,
  Moon,
  PlayCircle,
  RefreshCw,
  ShieldCheck,
  Sun,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useLifeOS } from '../context/LifeOSContext';
import { runComprehensiveAudit, type FullAuditReport } from '../engines/auditEngine';
import { formatIDR } from '../engines/financialEngine';
import {
  exportLifeDataToJSON,
  exportSnapshotsAndTransactionsToCSV,
} from '../engines/snapshotEngine';
import { PWAInstallButton } from '../components/SystemShellControls';

export const SettingsView: React.FC = () => {
  const {
    state,
    authUser,
    syncStatus,
    geminiVerified,
    handleGoogleSignIn,
    handleSignOut,
    syncNow,
    toggleTheme,
    updateProfile,
    loadSampleData,
    resetEmptyWorkspace,
    showToast,
  } = useLifeOS();

  const [displayName, setDisplayName] = useState(state.profile.displayName);
  const [monthlyBudget, setMonthlyBudget] = useState(state.profile.monthlyExpenseBudget);
  const [efMonths, setEfMonths] = useState(state.profile.emergencyFundTargetMonths);
  const [targetSavings, setTargetSavings] = useState(state.profile.targetSavingsRatio);
  const [confirmReset, setConfirmReset] = useState(false);

  const [auditReport, setAuditReport] = useState<FullAuditReport>(() =>
    runComprehensiveAudit({
      firebaseAuthenticated: Boolean(authUser),
      geminiTestedOnline: geminiVerified,
    })
  );

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      displayName: displayName.trim() || 'Pengguna Life OS',
      monthlyExpenseBudget: Math.max(0, Number(monthlyBudget) || 0),
      emergencyFundTargetMonths: Math.min(60, Math.max(1, Number(efMonths) || 6)),
      targetSavingsRatio: Math.min(100, Math.max(0, Number(targetSavings) || 20)),
    });
  };

  const handleRunAudit = () => {
    const rep = runComprehensiveAudit({
      firebaseAuthenticated: Boolean(authUser),
      geminiTestedOnline: geminiVerified,
    });
    setAuditReport(rep);
    showToast(
      rep.failCount === 0 ? 'success' : 'error',
      `Audit selesai: ${rep.passCount} PASS, ${rep.failCount} FAIL, ${rep.notTestedCount} NOT TESTED.`
    );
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
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-teal-600 dark:text-teal-400">
          Profil, Privasi, Sinkronisasi Cloud & Audit Sistem
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Pengaturan & Keamanan Data
        </h1>
      </div>

      {/* Firebase Authentication & Cloud Sync */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Cloud className="w-5 h-5 text-teal-500 mt-0.5 shrink-0" />
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Firebase Authentication & Cloud Firestore
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {authUser
                  ? `Masuk sebagai ${authUser.displayName || authUser.email} (${authUser.email}) · Status: ${syncStatus}`
                  : 'Saat ini berjalan dalam mode cache lokal offline-first. Masuk dengan Google untuk isolasi cloud pribadi & sinkronisasi lintas perangkat.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <PWAInstallButton />
            {authUser ? (
              <>
                <button
                  type="button"
                  onClick={syncNow}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Sinkronkan Sekarang
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-500/30 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" /> Keluar
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" /> Masuk dengan Google
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Profile & Preferences */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleSaveProfile}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Profil & Target Keuangan Pribadi
            </h2>
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              {state.profile.theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5" /> Mode Terang
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5" /> Mode Gelap
                </>
              )}
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs text-slate-500 mb-1">Nama Tampilan</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">
                Anggaran Pengeluaran Bulanan (Rp)
              </label>
              <input
                type="number"
                min={0}
                value={monthlyBudget}
                onChange={(e) => setMonthlyBudget(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-500 mb-1">
                  Target Dana Darurat (Bulan)
                </label>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={efMonths}
                  onChange={(e) => setEfMonths(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">
                  Target Rasio Tabungan (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={targetSavings}
                  onChange={(e) => setTargetSavings(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium cursor-pointer"
          >
            Simpan Pengaturan
          </button>
        </form>

        {/* Data Ownership, Export & Reset */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-teal-500" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Kendali Data & Ruang Kerja
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Seluruh data pribadi Anda dimiliki sepenuhnya oleh Anda. Anda dapat mengekspor cadangan lengkap, memuat data contoh realistis untuk eksplorasi, atau membersihkan ruang kerja.
          </p>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() =>
                triggerDownload(
                  `personal-life-os-backup-${state.activePeriod}.json`,
                  exportLifeDataToJSON(state),
                  'application/json'
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Unduh Backup JSON
            </button>
            <button
              type="button"
              onClick={() =>
                triggerDownload(
                  `personal-life-os-export-${state.activePeriod}.csv`,
                  exportSnapshotsAndTransactionsToCSV(state),
                  'text/csv;charset=utf-8;'
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Unduh CSV
            </button>
            <button
              type="button"
              onClick={loadSampleData}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-teal-500/40 text-xs font-medium text-teal-700 dark:text-teal-300 hover:bg-teal-500/10 cursor-pointer"
            >
              Muat Data Contoh
            </button>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Bersihkan Ruang Kerja Lokal ke Kosong
              </button>
            ) : (
              <div className="flex items-center gap-3">
                <span className="text-xs text-rose-600 dark:text-rose-400">
                  Yakin ingin mengosongkan ruang kerja lokal?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    resetEmptyWorkspace();
                    setConfirmReset(false);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-medium cursor-pointer"
                >
                  Ya, Kosongkan
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="text-xs text-slate-500 cursor-pointer"
                >
                  Batal
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Automated KPI Engine Audit & 12-Month Simulation Panel */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-5 h-5 text-teal-500 mt-0.5 shrink-0" />
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Audit KPI Engine & Simulasi Sintetis 12 Bulan
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Hasil terbaru: <strong className="text-emerald-600 dark:text-emerald-400">{auditReport.passCount} PASS</strong> ·{' '}
                <strong className={auditReport.failCount > 0 ? 'text-rose-500' : 'text-slate-500'}>
                  {auditReport.failCount} FAIL
                </strong>{' '}
                · <strong className="text-amber-600 dark:text-amber-400">{auditReport.notTestedCount} NOT TESTED</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleRunAudit}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium cursor-pointer whitespace-nowrap"
          >
            <PlayCircle className="w-4 h-4" /> Jalankan Ulang Audit & Simulasi
          </button>
        </div>

        {/* 12-Month Simulation Summary */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs border-y border-slate-100 dark:border-slate-800 py-3.5">
          <div>
            <p className="text-slate-500">Snapshot Terkunci</p>
            <p className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
              {auditReport.simulationSummary.snapshotsLocked} / 12 bulan
            </p>
          </div>
          <div>
            <p className="text-slate-500">Duplikat Diblokir</p>
            <p className="font-mono font-semibold text-teal-600 dark:text-teal-400 mt-0.5">
              {auditReport.simulationSummary.duplicatesBlocked} transaksi
            </p>
          </div>
          <div>
            <p className="text-slate-500">Mutasi Historis Dicegah</p>
            <p className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
              {auditReport.simulationSummary.historicalMutationsBlocked} percobaan
            </p>
          </div>
          <div>
            <p className="text-slate-500">Net Worth Akhir Tahun</p>
            <p className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
              {formatIDR(auditReport.simulationSummary.finalNetWorth, true)}
            </p>
          </div>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
          {auditReport.results.map((r) => (
            <div key={r.id} className="py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2">
              <div>
                <p className="font-medium text-slate-900 dark:text-white">
                  <span className="font-mono text-slate-400 mr-1.5">{r.id}</span>
                  {r.name}
                </p>
                <p className="text-slate-500 dark:text-slate-400 mt-0.5">{r.detail}</p>
              </div>
              <span
                className={`inline-flex items-center gap-1 font-mono font-semibold shrink-0 ${
                  r.status === 'PASS'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : r.status === 'FAIL'
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {r.status === 'PASS' && <CheckCircle2 className="w-3.5 h-3.5" />}
                {r.status === 'FAIL' && <XCircle className="w-3.5 h-3.5" />}
                {r.status}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
