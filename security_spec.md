# Security Specification — PERSONAL LIFE OS (Phase 0 Security TDD)

## 1. Core Data Invariants
1. **Strict Per-User Isolation**: Every document lives under `/users/{userId}` or `/users/{userId}/{subcollection}/{docId}`. No authenticated user can read, list, create, update, or delete another user's documents.
2. **Verified Email Gate**: All operations require `request.auth != null && request.auth.token.email_verified == true`.
3. **Immutable Monthly Snapshots**: Once a `MonthlySnapshot` is created with `locked: true`, it cannot be deleted or silently overwritten. Corrections are ONLY permitted if `correctionCount == existing().correctionCount + 1` AND an `AuditRecord` exists atomically in the same batch (`existsAfter`).
4. **Append-Only Audit Log**: `auditRecords` strictly forbid `update` and `delete`.
5. **Path ID & Volumetric Bounds**: All document IDs match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), and every string and array enforces explicit `.size()` ceilings.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Cross-User Read (PII Leak)**: User B reads `/users/userA`. Expected: `PERMISSION_DENIED`.
2. **Unverified Email Write**: Auth token with `email_verified: false` writes `/users/userA`. Expected: `PERMISSION_DENIED`.
3. **Identity Spoofing on Create**: User A creates `/users/userA/kpis/k1` with `userId: "userB"`. Expected: `PERMISSION_DENIED`.
4. **Shadow Field Injection**: User A creates `/users/userA` with extra key `isAdmin: true`. Expected: `PERMISSION_DENIED`.
5. **Document ID Poisoning**: User A creates `/users/userA/kpis/../../evil` or 200-char ID. Expected: `PERMISSION_DENIED`.
6. **Value Poisoning on Update**: User A updates `kpis/k1` setting `weight: "100"` (wrong type) or `notes` > 1000 chars. Expected: `PERMISSION_DENIED`.
7. **Immutable `createdAt` Tampering**: User A updates `goals/g1` changing `createdAt`. Expected: `PERMISSION_DENIED`.
8. **Silent Snapshot Overwrite**: User A updates locked `snapshots/2026-01` without incrementing `correctionCount` or creating a linked `auditRecord`. Expected: `PERMISSION_DENIED`.
9. **Snapshot Deletion**: User A attempts `delete` on `snapshots/2026-01`. Expected: `PERMISSION_DENIED`.
10. **Audit Record Tampering**: User A attempts `update` or `delete` on `auditRecords/a1`. Expected: `PERMISSION_DENIED`.
11. **Unbounded Array Bomb**: User A writes `goals/g1` with `dependencyIds` length > 20. Expected: `PERMISSION_DENIED`.
12. **Blanket List Scraping**: User B queries `/users/userA/transactions`. Expected: `PERMISSION_DENIED`.
