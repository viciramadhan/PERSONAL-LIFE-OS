import React, { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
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
import { ConfirmDialog } from '../components/UXHelpers';

interface SettingsViewProps {
  onBack: () => void;
  onReplayOnboarding: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ onBack, onReplayOnboarding }) => {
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
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [showAuditDetails, setShowAuditDetails] = useState(false);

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
    setShowAuditDetails(true);
    showToast(
      rep.failCount === 0 ? 'success' : 'error',
      `Pemeriksaan selesai: ${rep.passCount} Lulus, ${rep.failCount} Gagal, ${rep.notTestedCount} Belum Diuji.`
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
    showToast('success', `Cadangan ${filename} berhasil diunduh.`);
  };

  return (
    <div className="space-y-6">
      {/* Consistent Back Navigation & Page Header */}
      <div className="space-y-2">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[40px] inline-flex items-center gap-1.5 text-sm font-medium text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali
        </button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Profil & Pengaturan
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Kelola akun cloud, target pribadi, cadangan data, panduan singkat, dan pemeriksaan kualitas perhitungan.
          </p>
        </div>
      </div>

      {/* Akun Google & Sinkronisasi Cloud */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Cloud className="w-5 h-5 text-teal-600 dark:text-teal-400 mt-0.5 shrink-0" />
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Sinkronisasi Akun & Cloud
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                {authUser
                  ? `Masuk sebagai ${authUser.displayName || authUser.email} (${authUser.email}) · Status: ${syncStatus}`
                  : 'Saat ini data tersimpan aman di perangkat Anda (tetap bisa dipakai tanpa internet). Masuk dengan Google agar data tersinkron lintas perangkat.'}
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
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" /> Sinkronkan
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-500/30 text-xs sm:text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" /> Keluar
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs sm:text-sm font-medium cursor-pointer"
              >
                <LogIn className="w-4 h-4" /> Masuk dengan Google
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Profile + Data Ownership */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleSaveProfile}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Profil & Acuan Keuangan
            </h2>
            <button
              type="button"
              onClick={toggleTheme}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              {state.profile.theme === 'dark' ? (
                <>
                  <Sun className="w-4 h-4" /> Tema Terang
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4" /> Tema Gelap
                </>
              )}
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs text-slate-500 mb-1">Nama Panggilan Anda</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Contoh: Arif Pratama"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-500 mb-1">
                Batas Pengeluaran Bulanan (Rp)
              </label>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                value={monthlyBudget}
                onChange={(e) => setMonthlyBudget(Number(e.target.value))}
                className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm font-mono text-slate-900 dark:text-white"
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
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">
                  Target Tabungan (%)
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={targetSavings}
                  onChange={(e) => setTargetSavings(Number(e.target.value))}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium cursor-pointer"
          >
            Simpan Profil
          </button>
        </form>

        {/* Data Ownership & Help */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Cadangan Data & Panduan
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Seluruh catatan adalah milik Anda sepenuhnya. Anda dapat mengunduh cadangan, mencoba data contoh, menampilkan ulang panduan memulai, atau mengosongkan ruang kerja.
          </p>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={onReplayOnboarding}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-teal-500/40 text-xs font-medium text-teal-700 dark:text-teal-300 hover:bg-teal-500/10 cursor-pointer"
            >
              <BookOpen className="w-4 h-4" /> Tampilkan Panduan Singkat
            </button>
            <button
              type="button"
              onClick={() =>
                triggerDownload(
                  `personal-life-os-backup-${state.activePeriod}.json`,
                  exportLifeDataToJSON(state),
                  'application/json'
                )
              }
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Download className="w-4 h-4" /> Unduh Backup JSON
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
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Download className="w-4 h-4" /> Unduh CSV
            </button>
            <button
              type="button"
              onClick={loadSampleData}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Muat Data Contoh
            </button>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
            >
              <Trash2 className="w-4 h-4" /> Bersihkan Ruang Kerja Lokal ke Kosong
            </button>
          </div>
        </div>
      </div>

      {/* Pemeriksaan Kualitas Perhitungan & Simulasi 12 Bulan (preserved in submenu!) */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-5 h-5 text-teal-600 dark:text-teal-400 mt-0.5 shrink-0" />
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Pemeriksaan Akurasi Perhitungan & Simulasi 12 Bulan
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Memastikan rumus skor, bobot 100%, anti-duplikasi transaksi, dan keamanan rekap bulanan tetap akurat:{' '}
                <strong className="text-emerald-600 dark:text-emerald-400">
                  {auditReport.passCount} PASS
                </strong>{' '}
                ·{' '}
                <strong className={auditReport.failCount > 0 ? 'text-rose-500' : 'text-slate-500'}>
                  {auditReport.failCount} FAIL
                </strong>{' '}
                ·{' '}
                <strong className="text-amber-600 dark:text-amber-400">
                  {auditReport.notTestedCount} NOT TESTED
                </strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowAuditDetails((v) => !v)}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              {showAuditDetails ? 'Sembunyikan Detail' : 'Lihat Detail'}
            </button>
            <button
              type="button"
              onClick={handleRunAudit}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium cursor-pointer whitespace-nowrap"
            >
              <PlayCircle className="w-4 h-4" /> Jalankan Ulang
            </button>
          </div>
        </div>

        {showAuditDetails && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs border-y border-slate-100 dark:border-slate-800 py-3.5">
              <div>
                <p className="text-slate-500">Rekap Terkunci</p>
                <p className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
                  {auditReport.simulationSummary.snapshotsLocked} / 12 bulan
                </p>
              </div>
              <div>
                <p className="text-slate-500">Duplikat Dicegah</p>
                <p className="font-mono font-semibold text-teal-600 dark:text-teal-400 mt-0.5">
                  {auditReport.simulationSummary.duplicatesBlocked} transaksi
                </p>
              </div>
              <div>
                <p className="text-slate-500">Ubah Riwayat Dicegah</p>
                <p className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
                  {auditReport.simulationSummary.historicalMutationsBlocked} percobaan
                </p>
              </div>
              <div>
                <p className="text-slate-500">Aset Bersih Akhir Tahun</p>
                <p className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
                  {formatIDR(auditReport.simulationSummary.finalNetWorth, true)}
                </p>
              </div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
              {auditReport.results.map((r) => (
                <div
                  key={r.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-2"
                >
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
          </>
        )}
      </section>

      <ConfirmDialog
        open={confirmResetOpen}
        title="Kosongkan seluruh ruang kerja lokal?"
        description="Catatan lokal akan dibersihkan ke kondisi awal kosong agar Anda bisa memulai dari nol. Pastikan Anda sudah mengunduh cadangan JSON bila diperlukan."
        confirmLabel="Ya, Kosongkan"
        onConfirm={() => {
          resetEmptyWorkspace();
          setConfirmResetOpen(false);
        }}
        onCancel={() => setConfirmResetOpen(false)}
      />
    </div>
  );
};
