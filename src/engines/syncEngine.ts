import { buildTransactionDedupeKey } from './financialEngine';
import type {
  AuditRecord,
  FinancialTransaction,
  LifeOSState,
  MonthlySnapshot,
} from '../types/lifeos';

const SAFE_PHOTO_DATA_URI = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/;
const MAX_PHOTO_LENGTH = 120_000;

/**
 * Validates photo thumbnails so only safe raster data URIs within Firestore size bounds are accepted.
 */
export function sanitizePhotoThumbnail(value?: string | null): string | undefined {
  if (!value || typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_PHOTO_LENGTH) return undefined;
  if (!SAFE_PHOTO_DATA_URI.test(trimmed)) return undefined;
  return trimmed;
}

function toEpoch(iso?: string): number {
  if (!iso) return 0;
  const t = Date.parse(iso);
  return Number.isFinite(t) ? t : 0;
}

interface TimestampedEntity {
  id: string;
  userId?: string;
  updatedAt?: string;
  createdAt?: string;
}

function mergeByIdNewerWins<T extends TimestampedEntity>(
  localItems: T[],
  cloudItems: T[],
  targetUserId: string
): { items: T[]; hasLocalNewer: boolean } {
  const map = new Map<string, T>();
  let hasLocalNewer = false;

  for (const item of cloudItems) {
    map.set(item.id, { ...item, userId: targetUserId });
  }

  for (const localItem of localItems) {
    const normalized = { ...localItem, userId: targetUserId };
    const existing = map.get(localItem.id);
    if (!existing) {
      map.set(localItem.id, normalized);
      hasLocalNewer = true;
    } else if (toEpoch(localItem.updatedAt || localItem.createdAt) > toEpoch(existing.updatedAt || existing.createdAt)) {
      map.set(localItem.id, normalized);
      hasLocalNewer = true;
    }
  }

  return { items: Array.from(map.values()), hasLocalNewer };
}

function mergeTransactionsDeduplicated(
  localTxs: FinancialTransaction[],
  cloudTxs: FinancialTransaction[],
  targetUserId: string
): { items: FinancialTransaction[]; hasLocalNewer: boolean } {
  const byId = new Map<string, FinancialTransaction>();
  const seenDedupeKeys = new Set<string>();
  let hasLocalNewer = false;

  for (const tx of cloudTxs) {
    const key =
      tx.dedupeKey || buildTransactionDedupeKey(tx.type, tx.category, tx.amount, tx.date, tx.notes);
    if (seenDedupeKeys.has(key)) continue;
    seenDedupeKeys.add(key);
    byId.set(tx.id, { ...tx, userId: targetUserId, dedupeKey: key });
  }

  for (const tx of localTxs) {
    const key =
      tx.dedupeKey || buildTransactionDedupeKey(tx.type, tx.category, tx.amount, tx.date, tx.notes);
    const existingById = byId.get(tx.id);
    if (existingById) {
      if (toEpoch(tx.updatedAt) > toEpoch(existingById.updatedAt)) {
        byId.set(tx.id, { ...tx, userId: targetUserId, dedupeKey: key });
        hasLocalNewer = true;
      }
      continue;
    }
    if (seenDedupeKeys.has(key)) {
      // Identical transaction already exists in cloud under a different ID — prevent duplication
      continue;
    }
    seenDedupeKeys.add(key);
    byId.set(tx.id, { ...tx, userId: targetUserId, dedupeKey: key });
    hasLocalNewer = true;
  }

  const sorted = Array.from(byId.values()).sort((a, b) => b.date.localeCompare(a.date));
  return { items: sorted, hasLocalNewer };
}

function mergeSnapshotsImmutable(
  localSnaps: MonthlySnapshot[],
  cloudSnaps: MonthlySnapshot[],
  targetUserId: string
): { items: MonthlySnapshot[]; hasLocalNewer: boolean } {
  const byPeriod = new Map<string, MonthlySnapshot>();
  let hasLocalNewer = false;

  for (const snap of cloudSnaps) {
    byPeriod.set(snap.period, { ...snap, userId: targetUserId, locked: true });
  }

  for (const snap of localSnaps) {
    const existing = byPeriod.get(snap.period);
    if (!existing) {
      byPeriod.set(snap.period, { ...snap, userId: targetUserId, locked: true });
      hasLocalNewer = true;
    } else if ((snap.correctionCount || 0) > (existing.correctionCount || 0)) {
      // Only accept a strictly higher audited correction count
      byPeriod.set(snap.period, { ...snap, userId: targetUserId, locked: true });
      hasLocalNewer = true;
    }
  }

  const sorted = Array.from(byPeriod.values()).sort((a, b) => a.period.localeCompare(b.period));
  return { items: sorted, hasLocalNewer };
}

function mergeAuditRecordsAppendOnly(
  localAudits: AuditRecord[],
  cloudAudits: AuditRecord[],
  targetUserId: string
): { items: AuditRecord[]; hasLocalNewer: boolean } {
  const byId = new Map<string, AuditRecord>();
  let hasLocalNewer = false;

  for (const rec of cloudAudits) {
    byId.set(rec.id, { ...rec, userId: targetUserId });
  }
  for (const rec of localAudits) {
    if (!byId.has(rec.id)) {
      byId.set(rec.id, { ...rec, userId: targetUserId });
      hasLocalNewer = true;
    }
  }

  const sorted = Array.from(byId.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return { items: sorted, hasLocalNewer };
}

export interface MergeResult {
  merged: LifeOSState;
  hasLocalNewer: boolean;
  isolatedDifferentUser: boolean;
}

/**
 * Conflict-safe local + cloud state reconciliation with strict per-user data isolation.
 * - Never mixes data belonging to a different authenticated userId.
 * - Never lets older cloud data overwrite newer offline local edits.
 * - Deduplicates transactions and preserves immutable snapshot & append-only audit integrity.
 */
export function mergeLocalAndCloudState(
  local: LifeOSState,
  cloud: LifeOSState,
  userId: string
): MergeResult {
  const localOwner = local.profile?.userId;
  const isDifferentUser = Boolean(localOwner && localOwner !== 'local-user' && localOwner !== userId);

  if (isDifferentUser) {
    return {
      merged: cloud,
      hasLocalNewer: false,
      isolatedDifferentUser: true,
    };
  }

  let hasLocalNewer = false;

  const localProfileNewer = toEpoch(local.profile.updatedAt) > toEpoch(cloud.profile.updatedAt);
  if (localProfileNewer) hasLocalNewer = true;
  const profile = localProfileNewer
    ? {
        ...local.profile,
        userId,
        email: cloud.profile.email || local.profile.email,
      }
    : { ...cloud.profile, userId };

  const localFinNewer =
    toEpoch(local.financeState.updatedAt) > toEpoch(cloud.financeState.updatedAt);
  if (localFinNewer) hasLocalNewer = true;
  const financeState = localFinNewer
    ? { ...local.financeState, userId }
    : { ...cloud.financeState, userId };

  const divs = mergeByIdNewerWins(local.divisions, cloud.divisions, userId);
  const kpis = mergeByIdNewerWins(local.kpis, cloud.kpis, userId);
  const visions = mergeByIdNewerWins(local.visions, cloud.visions, userId);
  const goals = mergeByIdNewerWins(local.goals, cloud.goals, userId);
  const actions = mergeByIdNewerWins(local.actions, cloud.actions, userId);
  const dailyLogs = mergeByIdNewerWins(local.dailyLogs, cloud.dailyLogs, userId);
  const transactions = mergeTransactionsDeduplicated(local.transactions, cloud.transactions, userId);
  const balanceAssessments = mergeByIdNewerWins(
    local.balanceAssessments,
    cloud.balanceAssessments,
    userId
  );
  const snapshots = mergeSnapshotsImmutable(local.snapshots, cloud.snapshots, userId);
  const auditRecords = mergeAuditRecordsAppendOnly(local.auditRecords, cloud.auditRecords, userId);
  const aiRecommendations = mergeByIdNewerWins(
    local.aiRecommendations,
    cloud.aiRecommendations,
    userId
  );

  hasLocalNewer =
    hasLocalNewer ||
    divs.hasLocalNewer ||
    kpis.hasLocalNewer ||
    visions.hasLocalNewer ||
    goals.hasLocalNewer ||
    actions.hasLocalNewer ||
    dailyLogs.hasLocalNewer ||
    transactions.hasLocalNewer ||
    balanceAssessments.hasLocalNewer ||
    snapshots.hasLocalNewer ||
    auditRecords.hasLocalNewer ||
    aiRecommendations.hasLocalNewer;

  const mergedAlerts = {
    ...cloud.alertOverrides,
    ...local.alertOverrides,
  };

  const merged: LifeOSState = {
    profile,
    activePeriod: local.activePeriod || cloud.activePeriod,
    divisions: divs.items.length > 0 ? divs.items : cloud.divisions,
    kpis: kpis.items,
    visions: visions.items,
    goals: goals.items,
    actions: actions.items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    dailyLogs: dailyLogs.items.sort((a, b) =>
      `${b.date}T${b.time}`.localeCompare(`${a.date}T${a.time}`)
    ),
    transactions: transactions.items,
    financeState,
    balanceAssessments: balanceAssessments.items,
    snapshots: snapshots.items,
    auditRecords: auditRecords.items,
    aiRecommendations: aiRecommendations.items
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 20),
    alertOverrides: mergedAlerts,
    chatHistory: local.chatHistory.length >= cloud.chatHistory.length ? local.chatHistory : cloud.chatHistory,
  };

  return { merged, hasLocalNewer, isolatedDifferentUser: false };
}
