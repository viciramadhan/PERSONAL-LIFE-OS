import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { LiforaLogo } from './LiforaLogo';
import { LegalModal, type LegalDocType } from './LegalModal';
import { useLifeOS } from '../context/LifeOSContext';
import {
  validateEmail,
  validatePasswordStrength,
  validateRegistrationInput,
} from '../engines/authPolicy';

type AuthMode = 'login' | 'register' | 'forgot';

const GoogleMark: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
    <path
      fill="#4285F4"
      d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.44a5.51 5.51 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.57-5.15 3.57-8.65z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.94H1.28v3.1A12 12 0 0 0 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.3a7.21 7.21 0 0 1 0-4.6V6.6H1.28a12 12 0 0 0 0 10.8l4-3.1z"
    />
    <path
      fill="#EA4335"
      d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.6l4 3.1c.95-2.83 3.6-4.94 6.72-4.94z"
    />
  </svg>
);

export const AuthGateView: React.FC = () => {
  const {
    authUser,
    authAccess,
    handleEmailSignIn,
    handleEmailRegister,
    handleGoogleSignIn,
    handlePasswordReset,
    handleResendVerification,
    handleRefreshVerification,
    handleSignOut,
  } = useLifeOS();

  const [mode, setMode] = useState<AuthMode>('login');
  const [legalOpen, setLegalOpen] = useState(false);
  const [legalDoc, setLegalDoc] = useState<LegalDocType>('privacy');

  // Shared form states
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [rememberSession, setRememberSession] = useState(true);
  const [acceptedPolicies, setAcceptedPolicies] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const pwdStrength = validatePasswordStrength(password);

  const openLegal = (docType: LegalDocType) => {
    setLegalDoc(docType);
    setLegalOpen(true);
  };

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMsg(null);
    setSuccessMsg(null);
    setPassword('');
    setConfirmPassword('');
  };

  const onSubmitLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!validateEmail(email)) {
      setErrorMsg('Masukkan alamat email yang valid.');
      return;
    }
    if (!password) {
      setErrorMsg('Masukkan password akun Anda.');
      return;
    }

    setSubmitting(true);
    const res = await handleEmailSignIn(email, password, rememberSession);
    setSubmitting(false);
    if (!res.ok && res.error) {
      setErrorMsg(res.error);
    }
  };

  const onSubmitRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const validation = validateRegistrationInput({
      displayName,
      email,
      password,
      confirmPassword,
      acceptedPolicies,
    });
    if (!validation.valid) {
      const firstErr = Object.values(validation.errors).find(Boolean);
      setErrorMsg(firstErr || 'Periksa kembali formulir pendaftaran Anda.');
      return;
    }

    setSubmitting(true);
    const res = await handleEmailRegister(displayName, email, password);
    setSubmitting(false);
    if (!res.ok && res.error) {
      setErrorMsg(res.error);
    }
  };

  const onSubmitForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!validateEmail(email)) {
      setErrorMsg('Masukkan alamat email terdaftar dengan format yang valid.');
      return;
    }

    setSubmitting(true);
    const res = await handlePasswordReset(email);
    setSubmitting(false);
    if (res.ok) {
      setSuccessMsg(
        'Tautan pengaturan ulang password telah dikirim ke email Anda. Periksa kotak masuk atau folder Spam.'
      );
    } else if (res.error) {
      setErrorMsg(res.error);
    }
  };

  const onGoogleClick = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setGoogleLoading(true);
    const res = await handleGoogleSignIn(rememberSession);
    setGoogleLoading(false);
    if (!res.ok && res.error) {
      setErrorMsg(res.error);
    }
  };

  const onCheckVerification = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setSubmitting(true);
    const res = await handleRefreshVerification();
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(
        res.error ||
          'Email Anda belum terdeteksi terverifikasi. Klik tautan verifikasi di kotak masuk lalu coba lagi.'
      );
    }
  };

  const onResendEmail = async () => {
    if (resendCooldown > 0) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setSubmitting(true);
    const res = await handleResendVerification();
    setSubmitting(false);
    if (res.ok) {
      setResendCooldown(60);
      setSuccessMsg('Email verifikasi baru telah dikirim. Periksa kotak masuk dan folder Spam Anda.');
    } else if (res.error) {
      setErrorMsg(res.error);
    }
  };

  // Dedicated Email Verification Gate (blocks private dashboard until verified)
  if (authAccess === 'unverified_email' && authUser) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 flex items-center justify-center p-4 sm:p-6 pt-safe pb-safe">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1629] p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col items-center text-center space-y-3">
            <LiforaLogo size="lg" />
            <div>
              <p className="font-display text-xs font-bold tracking-[0.14em] text-teal-600 dark:text-teal-400">
                LIFORA
              </p>
              <h1 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                Verifikasi Email Anda
              </h1>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                Demi keamanan data pribadi Anda, verifikasi alamat email sebelum mengakses ruang kerja LIFORA.
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-teal-500/25 bg-teal-500/8 p-4 space-y-2 text-xs sm:text-sm">
            <div className="flex items-center gap-2 font-semibold text-teal-700 dark:text-teal-300">
              <Mail className="w-4 h-4 shrink-0" />
              <span className="truncate">{authUser.email}</span>
            </div>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
              Kami telah mengirim tautan verifikasi ke email tersebut. Buka email Anda dan ketuk tautan konfirmasi.
            </p>
            <ul className="list-disc pl-4 space-y-1 text-xs text-slate-500 dark:text-slate-400">
              <li>Periksa folder <strong>Spam</strong>, <strong>Promosi</strong>, atau <strong>Semua Email</strong> bila belum terlihat.</li>
              <li>Tunggu 1–2 menit lalu ketuk <strong>Kirim Ulang</strong> jika email belum diterima.</li>
            </ul>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 flex items-start gap-2.5 text-xs text-rose-700 dark:text-rose-300"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 flex items-start gap-2.5 text-xs text-emerald-700 dark:text-emerald-300"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onCheckVerification}
              disabled={submitting}
              className="w-full min-h-[48px] rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              Saya Sudah Verifikasi — Lanjutkan
            </button>

            <button
              type="button"
              onClick={onResendEmail}
              disabled={submitting || resendCooldown > 0}
              className="w-full min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              {resendCooldown > 0
                ? `Kirim Ulang dalam ${resendCooldown} detik`
                : 'Kirim Ulang Email Verifikasi'}
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              className="w-full min-h-[44px] rounded-xl text-xs font-medium text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Keluar & Gunakan Akun Lain
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0B1120] text-slate-900 dark:text-slate-100 flex flex-col lg:grid lg:grid-cols-12 pt-safe pb-safe">
      {/* Desktop Left Editorial Brand Panel (clean 60-30-10 calm aesthetic) */}
      <aside className="hidden lg:flex lg:col-span-6 xl:col-span-7 flex-col justify-between p-12 xl:p-16 border-r border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-[#0E1629]">
        <div className="flex items-center gap-3">
          <LiforaLogo size="lg" />
          <div>
            <span className="block font-display text-lg font-extrabold tracking-[0.08em] text-slate-900 dark:text-white leading-none">
              LIFORA
            </span>
            <span className="block text-xs text-slate-500 dark:text-slate-400 mt-1">
              Live Better. Stay Balanced. Build Your Future.
            </span>
          </div>
        </div>

        <div className="max-w-lg space-y-6">
          <h2 className="font-display text-3xl xl:text-4xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
            Satu ruang tenang untuk menjaga hidup tetap seimbang dan terarah.
          </h2>
          <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            Hidup yang lebih baik bukan sekadar mengejar produktivitas tanpa henti, melainkan membangun kesehatan, keharmonisan keluarga, keuangan yang sehat, dan arah masa depan 10 tahun secara berkelanjutan.
          </p>

          <div className="pt-4 border-t border-slate-200/70 dark:border-slate-800 space-y-3 text-sm text-slate-600 dark:text-slate-300">
            <div className="flex items-start gap-2.5">
              <Check className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
              <span>Catat aktivitas harian dan transaksi keuangan kurang dari 30 detik.</span>
            </div>
            <div className="flex items-start gap-2.5">
              <Check className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
              <span>Pantau keseimbangan hidup, target 1–10 tahun, dan analisis AI Advisor berbasis data nyata.</span>
            </div>
            <div className="flex items-start gap-2.5">
              <Check className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
              <span>Data pribadi terisolasi per akun dengan enkripsi HTTPS dan sinkronisasi aman lintas perangkat.</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            Autentikasi Firebase Terverifikasi
          </span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => openLegal('privacy')}
            className="hover:text-teal-600 dark:hover:text-teal-400 hover:underline cursor-pointer"
          >
            Kebijakan Privasi
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => openLegal('terms')}
            className="hover:text-teal-600 dark:hover:text-teal-400 hover:underline cursor-pointer"
          >
            Syarat Penggunaan
          </button>
        </div>
      </aside>

      {/* Main Mobile-First Authentication Column */}
      <main className="flex-1 lg:col-span-6 xl:col-span-5 flex flex-col justify-center px-4 py-8 sm:px-8 lg:px-10 xl:px-14">
        <div className="w-full max-w-md mx-auto space-y-6">
          {/* Mobile Brand Header */}
          <div className="flex flex-col items-center text-center lg:items-start lg:text-left space-y-2">
            <div className="lg:hidden mb-1">
              <LiforaLogo size="lg" />
            </div>
            <div className="lg:hidden">
              <span className="block font-display text-lg font-extrabold tracking-[0.1em] text-slate-900 dark:text-white leading-none">
                LIFORA
              </span>
              <span className="block text-xs text-slate-500 dark:text-slate-400 mt-1">
                Live Better. Stay Balanced. Build Your Future.
              </span>
            </div>

            {mode === 'login' && (
              <div className="pt-2 lg:pt-0">
                <h1 className="font-display text-2xl sm:text-[26px] font-bold tracking-tight text-slate-900 dark:text-white">
                  Selamat Datang Kembali
                </h1>
                <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                  Masuk untuk melanjutkan perjalanan membangun kehidupan yang lebih seimbang.
                </p>
              </div>
            )}

            {mode === 'register' && (
              <div className="pt-2 lg:pt-0">
                <h1 className="font-display text-2xl sm:text-[26px] font-bold tracking-tight text-slate-900 dark:text-white">
                  Buat Akun LIFORA
                </h1>
                <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                  Mulai kelola keseimbangan hidup, kesehatan, keluarga, dan keuangan Anda secara pribadi.
                </p>
              </div>
            )}

            {mode === 'forgot' && (
              <div className="pt-2 lg:pt-0 w-full">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="mb-3 min-h-[36px] inline-flex items-center gap-1.5 text-xs font-medium text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Kembali ke halaman masuk
                </button>
                <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                  Atur Ulang Password
                </h1>
                <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                  Masukkan email akun LIFORA Anda. Kami akan mengirimkan tautan aman untuk membuat password baru.
                </p>
              </div>
            )}
          </div>

          {/* Card Surface */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1629] p-5 sm:p-6 shadow-sm space-y-5">
            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-rose-700 dark:text-rose-300 leading-relaxed"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div
                role="status"
                className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-emerald-700 dark:text-emerald-300 leading-relaxed"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* LOGIN FORM */}
            {mode === 'login' && (
              <form onSubmit={onSubmitLogin} noValidate className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="login-email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@email.com"
                      className="w-full min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/70 pl-10 pr-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="text-xs font-medium text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
                    >
                      Lupa Password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Masukkan password Anda"
                      className="w-full min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/70 pl-10 pr-12 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                      className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <label className="flex items-center gap-2.5 min-h-[36px] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberSession}
                    onChange={(e) => setRememberSession(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-teal-600 focus:ring-teal-500"
                  />
                  <span className="text-xs text-slate-600 dark:text-slate-300">
                    Ingat sesi login di perangkat ini
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={submitting || googleLoading}
                  className="w-full min-h-[48px] rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {submitting ? 'Memproses...' : 'Masuk'}
                </button>

                <div className="relative py-1">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-slate-200 dark:border-slate-800" />
                  </div>
                  <div className="relative flex justify-center text-[11px]">
                    <span className="px-2.5 bg-white dark:bg-[#0E1629] text-slate-400">
                      atau lanjutkan dengan
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onGoogleClick}
                  disabled={submitting || googleLoading}
                  className="w-full min-h-[48px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-60 text-slate-800 dark:text-slate-100 text-sm font-medium inline-flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
                >
                  {googleLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <GoogleMark />}
                  {googleLoading ? 'Menghubungkan ke Google...' : 'Masuk dengan Google'}
                </button>
              </form>
            )}

            {/* REGISTRATION FORM */}
            {mode === 'register' && (
              <form onSubmit={onSubmitRegister} noValidate className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="reg-name"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Nama Lengkap
                  </label>
                  <div className="relative">
                    <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="reg-name"
                      type="text"
                      autoComplete="name"
                      maxLength={120}
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Contoh: Arif Pratama"
                      className="w-full min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/70 pl-10 pr-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="reg-email"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="reg-email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@email.com"
                      className="w-full min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/70 pl-10 pr-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="reg-password"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="reg-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimal 8 karakter (huruf besar, kecil, angka)"
                      className="w-full min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/70 pl-10 pr-12 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                      className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {password.length > 0 && (
                    <div className="pt-1 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500 dark:text-slate-400">Kekuatan password</span>
                        <span
                          className={`font-medium ${
                            pwdStrength.score >= 3
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : pwdStrength.score === 2
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {pwdStrength.label}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1">
                        {[1, 2, 3, 4].map((step) => (
                          <div
                            key={step}
                            className={`h-1 rounded-full transition-colors ${
                              pwdStrength.score >= step
                                ? pwdStrength.score >= 3
                                  ? 'bg-emerald-500'
                                  : pwdStrength.score === 2
                                    ? 'bg-amber-500'
                                    : 'bg-rose-500'
                                : 'bg-slate-200 dark:bg-slate-800'
                            }`}
                          />
                        ))}
                      </div>
                      <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className={pwdStrength.checks.minLength ? 'text-emerald-600 dark:text-emerald-400' : ''}>
                          {pwdStrength.checks.minLength ? '✓' : '·'} Minimal 8 karakter
                        </span>
                        <span className={pwdStrength.checks.hasUppercase ? 'text-emerald-600 dark:text-emerald-400' : ''}>
                          {pwdStrength.checks.hasUppercase ? '✓' : '·'} Huruf besar (A–Z)
                        </span>
                        <span className={pwdStrength.checks.hasLowercase ? 'text-emerald-600 dark:text-emerald-400' : ''}>
                          {pwdStrength.checks.hasLowercase ? '✓' : '·'} Huruf kecil (a–z)
                        </span>
                        <span className={pwdStrength.checks.hasNumber ? 'text-emerald-600 dark:text-emerald-400' : ''}>
                          {pwdStrength.checks.hasNumber ? '✓' : '·'} Angka (0–9)
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="reg-confirm"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Konfirmasi Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="reg-confirm"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Ulangi password Anda"
                      className="w-full min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/70 pl-10 pr-12 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      aria-label={
                        showConfirmPassword
                          ? 'Sembunyikan konfirmasi password'
                          : 'Tampilkan konfirmasi password'
                      }
                      className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <label className="flex items-start gap-2.5 cursor-pointer select-none pt-0.5">
                  <input
                    type="checkbox"
                    checked={acceptedPolicies}
                    onChange={(e) => setAcceptedPolicies(e.target.checked)}
                    className="mt-0.5 w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-teal-600 focus:ring-teal-500 shrink-0"
                  />
                  <span className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Saya menyetujui{' '}
                    <button
                      type="button"
                      onClick={() => openLegal('privacy')}
                      className="font-medium text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
                    >
                      Kebijakan Privasi
                    </button>{' '}
                    dan{' '}
                    <button
                      type="button"
                      onClick={() => openLegal('terms')}
                      className="font-medium text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
                    >
                      Syarat Penggunaan
                    </button>{' '}
                    LIFORA.
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={submitting || googleLoading}
                  className="w-full min-h-[48px] rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {submitting ? 'Membuat Akun...' : 'Buat Akun'}
                </button>
              </form>
            )}

            {/* FORGOT PASSWORD FORM */}
            {mode === 'forgot' && (
              <form onSubmit={onSubmitForgot} noValidate className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="forgot-email"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Email Terdaftar
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="forgot-email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@email.com"
                      className="w-full min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/70 pl-10 pr-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/40 focus:border-teal-500"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[48px] rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {submitting ? 'Mengirim Tautan...' : 'Kirim Tautan Reset Password'}
                </button>
              </form>
            )}
          </div>

          {/* Mode Toggle Footer */}
          <div className="text-center space-y-3">
            {mode === 'login' ? (
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                Belum punya akun LIFORA?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className="font-semibold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
                >
                  Daftar Akun
                </button>
              </p>
            ) : (
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                Sudah memiliki akun LIFORA?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="font-semibold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
                >
                  Masuk Sekarang
                </button>
              </p>
            )}

            <div className="flex items-center justify-center gap-3 text-xs text-slate-500 dark:text-slate-400">
              <button
                type="button"
                onClick={() => openLegal('privacy')}
                className="hover:text-teal-600 dark:hover:text-teal-400 hover:underline cursor-pointer"
              >
                Kebijakan Privasi
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => openLegal('terms')}
                className="hover:text-teal-600 dark:hover:text-teal-400 hover:underline cursor-pointer"
              >
                Syarat Penggunaan
              </button>
            </div>
          </div>
        </div>
      </main>

      <LegalModal
        open={legalOpen}
        docType={legalDoc}
        onChangeDoc={setLegalDoc}
        onClose={() => setLegalOpen(false)}
      />
    </div>
  );
};
