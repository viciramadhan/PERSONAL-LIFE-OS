import fs from 'fs';
import path from 'path';
import { getApp, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

export const ALLOWED_ADVISOR_MODES = [
  'monthly_review',
  'life_balance',
  'goal_progress',
  'financial_scenario',
  'early_warning',
  'strategic_recommendations',
  'ten_year_review',
] as const;

export type AllowedAdvisorMode = (typeof ALLOWED_ADVISOR_MODES)[number];

export const ADVISOR_LIMITS = {
  MAX_MESSAGE_CHARS: 1500,
  MAX_HISTORY_ITEMS: 8,
  MAX_HISTORY_CONTENT_CHARS: 2500,
  MAX_CONTEXT_BYTES: 45_000,
  MAX_ASSUMPTIONS_BYTES: 4_000,
  MINUTE_WINDOW_MS: 60_000,
  MAX_REQUESTS_PER_MINUTE: 15,
  DAY_WINDOW_MS: 24 * 60 * 60 * 1000,
  MAX_REQUESTS_PER_DAY: 120,
} as const;

let cachedAdminApp: App | null = null;

function readConfiguredProjectId(): string | null {
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (!fs.existsSync(configPath)) return null;
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf8')) as { projectId?: string };
    const projectId = typeof raw.projectId === 'string' ? raw.projectId.trim() : '';
    if (!projectId || projectId === 'remixed-project-id') return null;
    return projectId;
  } catch {
    return null;
  }
}

export function getFirebaseAdminApp(): App | null {
  if (cachedAdminApp) return cachedAdminApp;
  const projectId = readConfiguredProjectId();
  if (!projectId) return null;
  cachedAdminApp = getApps().length ? getApp() : initializeApp({ projectId });
  return cachedAdminApp;
}

export interface AuthVerificationResult {
  ok: boolean;
  uid?: string;
  email?: string;
  status?: number;
  error?: string;
}

/**
 * Verifies a Firebase ID token from the Authorization: Bearer header.
 * Uses verifyIdToken(token) which requires no IAM permissions and works on all Firebase tiers.
 */
export async function verifyFirebaseBearerToken(
  authorizationHeader: string | undefined
): Promise<AuthVerificationResult> {
  if (!authorizationHeader || typeof authorizationHeader !== 'string') {
    return {
      ok: false,
      status: 401,
      error: 'Silakan masuk dengan akun Google terlebih dahulu untuk menggunakan AI Advisor LIFORA.',
    };
  }

  const match = /^Bearer\s+([A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+)$/.exec(
    authorizationHeader.trim()
  );
  if (!match) {
    return {
      ok: false,
      status: 401,
      error: 'Sesi autentikasi tidak valid. Silakan masuk kembali dengan akun Google Anda.',
    };
  }

  const token = match[1];
  if (token.length > 8192) {
    return {
      ok: false,
      status: 401,
      error: 'Token sesi melebihi batas ukuran yang diizinkan.',
    };
  }

  const adminApp = getFirebaseAdminApp();
  if (!adminApp) {
    return {
      ok: false,
      status: 503,
      error: 'Konfigurasi autentikasi server belum tersedia.',
    };
  }

  try {
    const decoded = await getAuth(adminApp).verifyIdToken(token);
    if (!decoded.uid) {
      return {
        ok: false,
        status: 401,
        error: 'Identitas pengguna tidak valid. Silakan masuk ulang.',
      };
    }
    if (decoded.email && decoded.email_verified === false) {
      return {
        ok: false,
        status: 403,
        error: 'Email akun Google Anda belum terverifikasi.',
      };
    }
    return {
      ok: true,
      uid: decoded.uid,
      email: decoded.email,
    };
  } catch {
    return {
      ok: false,
      status: 401,
      error: 'Sesi login Anda telah berakhir atau tidak sah. Silakan masuk ulang untuk melanjutkan.',
    };
  }
}

export interface RateLimitCheck {
  allowed: boolean;
  retryAfterSec?: number;
  error?: string;
}

/**
 * Bounded sliding-window rate limiter with per-minute burst and daily quota controls.
 */
export class AdvisorRateLimiter {
  private readonly minuteBuckets = new Map<string, number[]>();
  private readonly dayBuckets = new Map<string, number[]>();
  private readonly maxPerMinute: number;
  private readonly maxPerDay: number;

  constructor(
    maxPerMinute: number = ADVISOR_LIMITS.MAX_REQUESTS_PER_MINUTE,
    maxPerDay: number = ADVISOR_LIMITS.MAX_REQUESTS_PER_DAY
  ) {
    this.maxPerMinute = maxPerMinute;
    this.maxPerDay = maxPerDay;
  }

  checkAndConsume(key: string, now = Date.now()): RateLimitCheck {
    // Periodic cleanup to keep memory bounded
    if (this.dayBuckets.size > 5000) {
      this.pruneAll(now);
    }

    const minCutoff = now - ADVISOR_LIMITS.MINUTE_WINDOW_MS;
    const minEntries = (this.minuteBuckets.get(key) || []).filter((ts) => ts > minCutoff);
    if (minEntries.length >= this.maxPerMinute) {
      const oldest = minEntries[0];
      const retryAfterSec = Math.max(1, Math.ceil((oldest + ADVISOR_LIMITS.MINUTE_WINDOW_MS - now) / 1000));
      this.minuteBuckets.set(key, minEntries);
      return {
        allowed: false,
        retryAfterSec,
        error: `Terlalu banyak permintaan dalam satu menit. Silakan coba lagi dalam ${retryAfterSec} detik.`,
      };
    }

    const dayCutoff = now - ADVISOR_LIMITS.DAY_WINDOW_MS;
    const dayEntries = (this.dayBuckets.get(key) || []).filter((ts) => ts > dayCutoff);
    if (dayEntries.length >= this.maxPerDay) {
      const oldest = dayEntries[0];
      const retryAfterSec = Math.max(60, Math.ceil((oldest + ADVISOR_LIMITS.DAY_WINDOW_MS - now) / 1000));
      this.dayBuckets.set(key, dayEntries);
      return {
        allowed: false,
        retryAfterSec,
        error: 'Batas penggunaan harian AI Advisor untuk akun Anda telah tercapai. Silakan coba lagi besok.',
      };
    }

    minEntries.push(now);
    dayEntries.push(now);
    this.minuteBuckets.set(key, minEntries);
    this.dayBuckets.set(key, dayEntries);
    return { allowed: true };
  }

  private pruneAll(now: number) {
    const minCutoff = now - ADVISOR_LIMITS.MINUTE_WINDOW_MS;
    for (const [k, v] of this.minuteBuckets.entries()) {
      const kept = v.filter((ts) => ts > minCutoff);
      if (kept.length === 0) this.minuteBuckets.delete(k);
      else this.minuteBuckets.set(k, kept);
    }
    const dayCutoff = now - ADVISOR_LIMITS.DAY_WINDOW_MS;
    for (const [k, v] of this.dayBuckets.entries()) {
      const kept = v.filter((ts) => ts > dayCutoff);
      if (kept.length === 0) this.dayBuckets.delete(k);
      else this.dayBuckets.set(k, kept);
    }
  }
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return Boolean(val) && typeof val === 'object' && !Array.isArray(val);
}

function byteLength(obj: unknown): number {
  try {
    return Buffer.byteLength(JSON.stringify(obj), 'utf8');
  } catch {
    return Number.POSITIVE_INFINITY;
  }
}

export interface ValidatedChatPayload {
  message: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  contextSnapshot: Record<string, unknown>;
}

export function validateChatRequest(
  body: unknown
): { ok: true; data: ValidatedChatPayload } | { ok: false; error: string } {
  if (!isPlainObject(body)) {
    return { ok: false, error: 'Format permintaan tidak valid.' };
  }

  const rawMessage = body.message;
  if (typeof rawMessage !== 'string' || !rawMessage.trim()) {
    return { ok: false, error: 'Pertanyaan tidak boleh kosong.' };
  }
  const message = rawMessage.trim();
  if (message.length > ADVISOR_LIMITS.MAX_MESSAGE_CHARS) {
    return {
      ok: false,
      error: `Pertanyaan terlalu panjang (maksimal ${ADVISOR_LIMITS.MAX_MESSAGE_CHARS} karakter).`,
    };
  }

  const history: Array<{ role: 'user' | 'assistant'; content: string }> = [];
  if (body.history !== undefined) {
    if (!Array.isArray(body.history)) {
      return { ok: false, error: 'Format riwayat percakapan tidak valid.' };
    }
    for (const item of body.history.slice(-ADVISOR_LIMITS.MAX_HISTORY_ITEMS)) {
      if (!isPlainObject(item)) continue;
      if (item.role !== 'user' && item.role !== 'assistant') continue;
      if (typeof item.content !== 'string') continue;
      history.push({
        role: item.role,
        content: item.content.trim().slice(0, ADVISOR_LIMITS.MAX_HISTORY_CONTENT_CHARS),
      });
    }
  }

  const contextSnapshot = isPlainObject(body.contextSnapshot) ? body.contextSnapshot : {};
  if (byteLength(contextSnapshot) > ADVISOR_LIMITS.MAX_CONTEXT_BYTES) {
    return {
      ok: false,
      error: 'Ukuran ringkasan konteks melebihi batas aman server.',
    };
  }

  return {
    ok: true,
    data: { message, history, contextSnapshot },
  };
}

export interface ValidatedAnalyzePayload {
  mode: AllowedAdvisorMode;
  contextSnapshot: Record<string, unknown>;
  scenarioAssumptions?: Record<string, unknown>;
}

export function validateAnalyzeRequest(
  body: unknown
): { ok: true; data: ValidatedAnalyzePayload } | { ok: false; error: string } {
  if (!isPlainObject(body)) {
    return { ok: false, error: 'Format permintaan analisis tidak valid.' };
  }

  const mode = body.mode;
  if (typeof mode !== 'string' || !(ALLOWED_ADVISOR_MODES as readonly string[]).includes(mode)) {
    return { ok: false, error: 'Jenis analisis yang dipilih tidak dikenali.' };
  }

  if (!isPlainObject(body.contextSnapshot)) {
    return { ok: false, error: 'Data konteks kehidupan tidak lengkap.' };
  }
  if (byteLength(body.contextSnapshot) > ADVISOR_LIMITS.MAX_CONTEXT_BYTES) {
    return { ok: false, error: 'Ukuran data konteks melebihi batas aman server.' };
  }

  let scenarioAssumptions: Record<string, unknown> | undefined;
  if (body.scenarioAssumptions !== undefined) {
    if (!isPlainObject(body.scenarioAssumptions)) {
      return { ok: false, error: 'Format asumsi simulasi tidak valid.' };
    }
    if (byteLength(body.scenarioAssumptions) > ADVISOR_LIMITS.MAX_ASSUMPTIONS_BYTES) {
      return { ok: false, error: 'Ukuran asumsi simulasi melebihi batas.' };
    }
    scenarioAssumptions = body.scenarioAssumptions;
  }

  return {
    ok: true,
    data: {
      mode: mode as AllowedAdvisorMode,
      contextSnapshot: body.contextSnapshot,
      scenarioAssumptions,
    },
  };
}

function sanitizeRecommendationItem(item: unknown) {
  if (!isPlainObject(item)) return null;
  const title = typeof item.title === 'string' ? item.title.trim().slice(0, 200) : '';
  const suggestedAction =
    typeof item.suggestedAction === 'string' ? item.suggestedAction.trim().slice(0, 400) : '';
  if (!title && !suggestedAction) return null;

  const conf =
    item.confidenceLevel === 'high' || item.confidenceLevel === 'low'
      ? item.confidenceLevel
      : 'medium';

  return {
    title: title || 'Langkah Disarankan',
    divisionId: typeof item.divisionId === 'string' ? item.divisionId.slice(0, 40) : undefined,
    supportingData:
      typeof item.supportingData === 'string'
        ? item.supportingData.trim().slice(0, 500)
        : 'Berdasarkan data yang tercatat.',
    reasoning:
      typeof item.reasoning === 'string' ? item.reasoning.trim().slice(0, 600) : '',
    assumptions:
      typeof item.assumptions === 'string' ? item.assumptions.trim().slice(0, 400) : '',
    confidenceLevel: conf as 'high' | 'medium' | 'low',
    suggestedAction: suggestedAction || title,
  };
}

export function validateAdvisorChatResponse(parsed: unknown): {
  reply: string;
  structuredItems: Array<NonNullable<ReturnType<typeof sanitizeRecommendationItem>>>;
} {
  if (!isPlainObject(parsed)) {
    throw new Error('Respons AI tidak berbentuk objek JSON yang sah.');
  }
  const reply = typeof parsed.reply === 'string' ? parsed.reply.trim() : '';
  if (!reply) {
    throw new Error('Respons AI tidak memuat jawaban teks.');
  }
  const rawItems = Array.isArray(parsed.structuredItems) ? parsed.structuredItems : [];
  const structuredItems = rawItems
    .slice(0, 5)
    .map(sanitizeRecommendationItem)
    .filter((x): x is NonNullable<typeof x> => x !== null);

  return { reply: reply.slice(0, 6000), structuredItems };
}

export function validateAdvisorAnalyzeResponse(parsed: unknown) {
  if (!isPlainObject(parsed)) {
    throw new Error('Respons analisis AI tidak berbentuk objek JSON yang sah.');
  }
  const title = typeof parsed.title === 'string' ? parsed.title.trim().slice(0, 200) : 'Laporan Analisis LIFORA';
  const summary = typeof parsed.summary === 'string' ? parsed.summary.trim().slice(0, 4000) : '';
  if (!summary) {
    throw new Error('Ringkasan analisis AI kosong.');
  }
  const confidenceLevel =
    parsed.confidenceLevel === 'high' || parsed.confidenceLevel === 'low'
      ? parsed.confidenceLevel
      : 'medium';
  const toStringList = (v: unknown, max: number) =>
    Array.isArray(v)
      ? v
          .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
          .slice(0, max)
          .map((s) => s.trim().slice(0, 400))
      : [];

  const rawItems = Array.isArray(parsed.items) ? parsed.items : [];
  const items = rawItems
    .slice(0, 6)
    .map(sanitizeRecommendationItem)
    .filter((x): x is NonNullable<typeof x> => x !== null);

  return {
    title,
    summary,
    confidenceLevel,
    facts: toStringList(parsed.facts, 8),
    assumptions: toStringList(parsed.assumptions, 6),
    risks: toStringList(parsed.risks, 6),
    reflectionQuestions: toStringList(parsed.reflectionQuestions, 5),
    items,
  };
}

export function toFriendlyAdvisorError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  if (raw.includes('503') || raw.includes('UNAVAILABLE') || raw.includes('high demand')) {
    return 'Layanan AI sedang sibuk sementara. Silakan coba lagi dalam beberapa detik.';
  }
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return 'Permintaan ke AI sedang padat. Tunggu sebentar lalu coba kirim ulang.';
  }
  return 'AI Advisor LIFORA sedang mengalami gangguan sementara. Silakan coba beberapa saat lagi.';
}
