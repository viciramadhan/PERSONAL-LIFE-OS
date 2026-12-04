import type { AppTab } from '../types/navigation';

export type AuthAccessState =
  | 'loading'
  | 'unauthenticated'
  | 'unverified_email'
  | 'authenticated';

export interface AuthUserLike {
  uid: string;
  email?: string | null;
  emailVerified: boolean;
}

export interface PasswordValidationResult {
  valid: boolean;
  score: 0 | 1 | 2 | 3 | 4;
  label: 'Sangat Lemah' | 'Lemah' | 'Cukup' | 'Kuat' | 'Sangat Kuat';
  errors: string[];
  checks: {
    minLength: boolean;
    hasUppercase: boolean;
    hasLowercase: boolean;
    hasNumber: boolean;
    hasSymbol: boolean;
  };
}

export interface RegistrationValidationResult {
  valid: boolean;
  errors: {
    displayName?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
    consent?: string;
  };
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SAFE_TABS: readonly AppTab[] = [
  'beranda',
  'aktivitas',
  'perkembangan',
  'keuangan',
  'advisor',
  'pengaturan',
];

const PATH_TO_TAB: Record<string, AppTab> = {
  '/': 'beranda',
  '/beranda': 'beranda',
  '/dashboard': 'beranda',
  '/aktivitas': 'aktivitas',
  '/perkembangan': 'perkembangan',
  '/keuangan': 'keuangan',
  '/advisor': 'advisor',
  '/ai-advisor': 'advisor',
  '/pengaturan': 'pengaturan',
  '/settings': 'pengaturan',
};

export function validateEmail(email: string): boolean {
  const trimmed = email.trim().toLowerCase();
  if (!trimmed || trimmed.length > 200) return false;
  return EMAIL_PATTERN.test(trimmed);
}

export function validatePasswordStrength(password: string): PasswordValidationResult {
  const checks = {
    minLength: password.length >= 8,
    hasUppercase: /[A-Z]/.test(password),
    hasLowercase: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSymbol: /[^A-Za-z0-9]/.test(password),
  };

  const errors: string[] = [];
  if (!checks.minLength) errors.push('Minimal 8 karakter.');
  if (!checks.hasUppercase) errors.push('Harus mengandung minimal 1 huruf besar (A–Z).');
  if (!checks.hasLowercase) errors.push('Harus mengandung minimal 1 huruf kecil (a–z).');
  if (!checks.hasNumber) errors.push('Harus mengandung minimal 1 angka (0–9).');

  let scoreCount = 0;
  if (checks.minLength) scoreCount++;
  if (checks.hasUppercase && checks.hasLowercase) scoreCount++;
  if (checks.hasNumber) scoreCount++;
  if (checks.hasSymbol || password.length >= 12) scoreCount++;

  const score = Math.min(4, scoreCount) as 0 | 1 | 2 | 3 | 4;
  const labels: Record<0 | 1 | 2 | 3 | 4, PasswordValidationResult['label']> = {
    0: 'Sangat Lemah',
    1: 'Lemah',
    2: 'Cukup',
    3: 'Kuat',
    4: 'Sangat Kuat',
  };

  return {
    valid: errors.length === 0,
    score,
    label: labels[score],
    errors,
    checks,
  };
}

export function validateRegistrationInput(input: {
  displayName: string;
  email: string;
  password: string;
  confirmPassword: string;
  acceptedPolicies: boolean;
}): RegistrationValidationResult {
  const errors: RegistrationValidationResult['errors'] = {};
  const trimmedName = input.displayName.trim();

  if (trimmedName.length < 2) {
    errors.displayName = 'Masukkan nama lengkap minimal 2 karakter.';
  } else if (trimmedName.length > 120) {
    errors.displayName = 'Nama lengkap maksimal 120 karakter.';
  }

  if (!validateEmail(input.email)) {
    errors.email = 'Format alamat email tidak valid.';
  }

  const pwd = validatePasswordStrength(input.password);
  if (!pwd.valid) {
    errors.password = pwd.errors[0];
  }

  if (!input.confirmPassword || input.password !== input.confirmPassword) {
    errors.confirmPassword = 'Konfirmasi password tidak cocok dengan password.';
  }

  if (!input.acceptedPolicies) {
    errors.consent = 'Anda perlu menyetujui Kebijakan Privasi dan Syarat Penggunaan.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Deterministic application-level authentication guard.
 * Enforces mandatory sign-in AND verified email before any private view or data access.
 */
export function evaluateAuthAccess(
  user: AuthUserLike | null,
  authReady: boolean
): AuthAccessState {
  if (!authReady) return 'loading';
  if (!user || !user.uid) return 'unauthenticated';
  if (!user.emailVerified) return 'unverified_email';
  return 'authenticated';
}

/**
 * Resolves a deep link path/query into a verified internal AppTab.
 * Rejects external URLs, protocol schemes, or unknown paths to prevent open redirects.
 */
export function resolveSafeRedirectTab(pathname: string, search = ''): AppTab {
  try {
    if (search) {
      const params = new URLSearchParams(search);
      const tabParam = (params.get('tab') || '').trim().toLowerCase() as AppTab;
      if ((SAFE_TABS as readonly string[]).includes(tabParam)) {
        return tabParam;
      }
    }
    const cleanPath = pathname.trim().toLowerCase().replace(/\/+$/, '') || '/';
    if (cleanPath.startsWith('http:') || cleanPath.startsWith('https:') || cleanPath.startsWith('javascript:')) {
      return 'beranda';
    }
    return PATH_TO_TAB[cleanPath] || 'beranda';
  } catch {
    return 'beranda';
  }
}

export interface SafeAuthErrorDiagnostic {
  code: string;
  message: string;
  customData?: Record<string, string | number | boolean | null>;
}

const SENSITIVE_KEY_PATTERN = /(token|secret|password|private|key|credential|authorization|cookie)/i;
const JWT_LIKE_PATTERN = /eyJ[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+/g;

function redactSensitiveText(text: string): string {
  return text.replace(JWT_LIKE_PATTERN, '[REDACTED_JWT]').slice(0, 400);
}

/**
 * Extracts diagnostic fields (code, message, safe customData) from Firebase/native auth errors
 * while strictly stripping tokens, credentials, passwords, or private keys.
 */
export function extractSafeAuthErrorDiagnostics(error: unknown): SafeAuthErrorDiagnostic {
  const errObj = error && typeof error === 'object' ? (error as Record<string, unknown>) : null;
  const rawCode = errObj && typeof errObj.code === 'string' ? errObj.code : 'unknown';
  const rawMessage =
    error instanceof Error
      ? error.message
      : errObj && typeof errObj.message === 'string'
        ? errObj.message
        : String(error ?? 'Unknown error');

  let safeCustomData: Record<string, string | number | boolean | null> | undefined;
  const rawCustomData = errObj?.customData;
  if (rawCustomData && typeof rawCustomData === 'object' && !Array.isArray(rawCustomData)) {
    const filtered: Record<string, string | number | boolean | null> = {};
    for (const [k, v] of Object.entries(rawCustomData as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(k)) continue;
      if (typeof v === 'string') {
        filtered[k] = redactSensitiveText(v);
      } else if (typeof v === 'number' || typeof v === 'boolean' || v === null) {
        filtered[k] = v;
      }
    }
    if (Object.keys(filtered).length > 0) {
      safeCustomData = filtered;
    }
  }

  return {
    code: rawCode.slice(0, 120),
    message: redactSensitiveText(rawMessage),
    ...(safeCustomData ? { customData: safeCustomData } : {}),
  };
}

export function mapFirebaseAuthError(error: unknown): string {
  const diag = extractSafeAuthErrorDiagnostics(error);
  const code = diag.code;
  const lowerMsg = diag.message.toLowerCase();

  switch (code) {
    case 'auth/invalid-email':
      return 'Format alamat email tidak valid. Periksa kembali penulisan email Anda.';
    case 'auth/user-disabled':
      return 'Akun ini sedang dinonaktifkan. Hubungi dukungan LIFORA untuk bantuan.';
    case 'auth/user-not-found':
      return 'Email belum terdaftar di LIFORA. Silakan daftar akun baru terlebih dahulu.';
    case 'auth/wrong-password':
    case 'auth/invalid-login-credentials':
      return 'Email atau password tidak sesuai. Periksa kembali atau gunakan Lupa Password.';
    case 'auth/invalid-credential':
      return 'Email/password atau kredensial login Google tidak valid. Silakan coba masuk kembali.';
    case 'auth/email-already-in-use':
      return 'Email ini sudah terdaftar. Silakan masuk menggunakan email tersebut atau reset password.';
    case 'auth/weak-password':
      return 'Password terlalu lemah. Gunakan minimal 8 karakter dengan huruf besar, huruf kecil, dan angka.';
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan dalam waktu singkat. Tunggu beberapa menit lalu coba lagi.';
    case 'auth/network-request-failed':
      return 'Koneksi internet tidak stabil. Periksa jaringan Anda lalu coba lagi.';
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Jendela login Google ditutup sebelum proses selesai. Anda dapat mencoba kembali kapan saja.';
    case 'auth/popup-blocked':
      return 'Browser memblokir jendela login Google. Izinkan popup untuk melanjutkan.';
    case 'auth/operation-not-allowed':
      return 'Metode login ini belum diaktifkan di Firebase Console proyek ini. Aktifkan di Authentication > Sign-in method.';
    case 'auth/requires-recent-login':
      return 'Demi keamanan, silakan masukkan ulang kredensial atau masuk kembali terlebih dahulu sebelum menghapus akun.';
    case 'auth/unauthorized-domain':
      return 'Domain aplikasi belum terdaftar di Authorized Domains Firebase Authentication.';
    case 'auth/account-exists-with-different-credential':
      return 'Email ini sudah terdaftar dengan metode masuk lain. Gunakan metode masuk sebelumnya.';
    default:
      break;
  }

  // Native Android Credential Manager / Google Sign-In messages
  if (
    lowerMsg.includes('cancel') ||
    lowerMsg.includes('user canceled') ||
    lowerMsg.includes('user cancelled') ||
    lowerMsg.includes('activity is cancelled')
  ) {
    return 'Pemilihan akun Google dibatalkan. Anda dapat mencoba kembali kapan saja.';
  }
  if (
    lowerMsg.includes('no credentials available') ||
    lowerMsg.includes('cannot find a matching credential') ||
    lowerMsg.includes('nocredentialexception')
  ) {
    return 'Tidak ada akun Google yang siap digunakan atau sertifikat SHA-1 Android (com.lifora.app) belum terdaftar di Firebase Console.';
  }
  if (
    lowerMsg.includes('developer_error') ||
    lowerMsg.includes('[10]') ||
    lowerMsg.includes('10:') ||
    lowerMsg.includes('client id')
  ) {
    return 'Konfigurasi Google Sign-In Android (SHA-1/SHA-256 atau OAuth Client ID untuk com.lifora.app) belum cocok di Firebase Console.';
  }
  if (lowerMsg.includes('network') || lowerMsg.includes('offline')) {
    return 'Koneksi internet tidak stabil. Periksa jaringan Anda lalu coba lagi.';
  }

  return 'Proses autentikasi belum berhasil. Periksa koneksi Anda dan coba kembali.';
}

const FORBIDDEN_DEV_HOSTS = new Set(['localhost', '127.0.0.1', '0.0.0.0', '10.0.2.2', '::1']);

/**
 * Validates that a configured production backend base URL is HTTPS and not a developer localhost address.
 */
export function validateProductionApiBaseUrl(rawUrl: string): { ok: true; origin: string } | { ok: false; error: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { ok: false, error: 'URL backend produksi belum dikonfigurasi.' };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return { ok: false, error: 'Konfigurasi server produksi wajib menggunakan HTTPS.' };
    }
    const hostname = parsed.hostname.toLowerCase();
    if (FORBIDDEN_DEV_HOSTS.has(hostname) || hostname.endsWith('.local')) {
      return {
        ok: false,
        error: 'URL backend produksi tidak boleh menggunakan localhost atau alamat lokal pengembang.',
      };
    }
    return { ok: true, origin: parsed.origin };
  } catch {
    return { ok: false, error: 'Format VITE_API_BASE_URL tidak valid.' };
  }
}

/**
 * Returns the HTTPS API URL for server requests.
 * - Web/PWA: uses same-origin relative `/api/*` when VITE_API_BASE_URL is empty, or validated HTTPS origin if set.
 * - Native Capacitor Android: requires a build-time HTTPS VITE_API_BASE_URL (rejects localhost/HTTP/empty).
 */
export function resolveApiUrl(
  endpointPath: string,
  options?: { overrideBaseUrl?: string; overrideIsNative?: boolean }
): string {
  const cleanEndpoint = endpointPath.startsWith('/') ? endpointPath : `/${endpointPath}`;
  const buildTimeBase =
    typeof import.meta !== 'undefined' && import.meta.env && typeof import.meta.env.VITE_API_BASE_URL === 'string'
      ? import.meta.env.VITE_API_BASE_URL
      : '';
  const configuredBase = (options?.overrideBaseUrl ?? buildTimeBase).trim();

  const isCapacitorNative =
    options?.overrideIsNative ??
    (typeof window !== 'undefined' &&
      Boolean((window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.()));

  if (configuredBase) {
    const validated = validateProductionApiBaseUrl(configuredBase);
    if (!validated.ok) {
      throw new Error(validated.error);
    }
    return `${validated.origin}${cleanEndpoint}`;
  }

  if (isCapacitorNative) {
    throw new Error(
      'Aplikasi Android LIFORA memerlukan VITE_API_BASE_URL (URL HTTPS Cloud Run) saat proses build.'
    );
  }

  return cleanEndpoint;
}
