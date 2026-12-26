# Security Specification — Survive the nights

## 1. Master Source of Truth & Data Invariants
- Collection: `/users/{userId}` (single owner-only profile document per authenticated player; contains private `email` PII, so no `list` queries and no cross-user `get` reads are permitted).
- No admin roles, privilege fields, or email-based authorization checks exist in this application.
- Because players register directly with Email/Password before inbox verification, owner access is gated strictly on `request.auth != null && request.auth.uid == userId` (never on client-supplied fields or unverified email strings).
- Passwords are handled exclusively by Firebase Authentication and are never stored in Firestore or `localStorage`.

### Invariants
1. **Identity Binding**: `uid` must equal both the `{userId}` path wildcard and `request.auth.uid` on `create`, and is immutable on `update`.
2. **Valid Document IDs**: `{userId}` must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
3. **Strict Schema**: Only the 8 defined keys (`uid`, `username`, `email`, `wins`, `losses`, `bestSurvivedSec`, `createdAt`, `updatedAt`) are allowed on `create`. No shadow/ghost fields (e.g., `role`, `isAdmin`, `password`).
4. **Type & Size Guards**: `username` is a string (`1..24` chars), `email` is a string (`3..120` chars), `wins`/`losses` are ints (`0..1000000`), `bestSurvivedSec` is an int (`0..360`).
5. **Initial Stats Integrity**: On `create`, `wins == 0`, `losses == 0`, `bestSurvivedSec == 0`.
6. **Temporal Integrity**: `createdAt == request.time` on `create` and immutable on `update`; `updatedAt == request.time` on both `create` and `update`.
7. **Action-Based Updates**: Updates must either rename the player (`['username', 'updatedAt']`) or record a single match outcome (`['wins', 'losses', 'bestSurvivedSec', 'updatedAt']`) where `wins`/`losses` increment by at most `+1` total (`+1` win OR `+1` loss) and `bestSurvivedSec` never decreases.
8. **PII Isolation**: Only the owner (`request.auth.uid == userId`) can `get` their document; `list` and `delete` are denied.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Spoofed UID on Create**: Authenticated as `userA`, create `/users/userA` with `{ uid: "userB", ... }` → DENIED.
2. **Cross-User Write**: Authenticated as `userA`, create/update `/users/userB` → DENIED.
3. **Cross-User PII Read**: Authenticated as `userA`, `get(/users/userB)` → DENIED.
4. **Collection Scraping**: Authenticated as `userA`, `list(/users)` → DENIED.
5. **Shadow / Ghost Field Injection**: Create `/users/userA` including `isAdmin: true` or `password: "secret"` → DENIED.
6. **Poisoned Document ID**: Write `/users/bad$id!...` or 200-char ID → DENIED.
7. **Oversized Username**: Create/update with 100-char `username` → DENIED.
8. **Forged Initial Wins**: Create `/users/userA` with `wins: 999` → DENIED.
9. **Spoofed Timestamp**: Create `/users/userA` with client-provided `createdAt` instead of `request.time` → DENIED.
10. **Immutable Email Tampering**: Update `/users/userA` changing `email` → DENIED.
11. **Value Poisoning on Update**: Update `/users/userA` setting `wins: "100"` (wrong type) or `wins: 999` (jump > 1) → DENIED.
12. **Stat Rollback / Negative Best Time**: Update `/users/userA` decreasing `bestSurvivedSec` or setting negative `losses` → DENIED.
