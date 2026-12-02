# Security Specification — Molla Varieties Store (Firebase Firestore)

## 1. Data Invariants
1. **Shop Ownership Isolation**: Every `/shops/{shopUid}/customers/{docId}` and `/shops/{shopUid}/transactions/{entryId}` document belongs strictly to `shopUid == request.auth.uid` and requires `ownerUid == request.auth.uid` with `request.auth.token.email_verified == true`.
2. **PII Protection**: Customer `phone` numbers live exclusively under `/shops/{shopUid}/customers/{docId}` and are unreadable and unwritable by any user other than the verified shop owner (`shopUid`).
3. **Referential Integrity**: A Transaction cannot be created or updated unless its `customerDocId` exists in `/shops/{shopUid}/customers/{customerDocId}`.
4. **Immutability & Server Timestamps**: `ownerUid`, `docId`/`entryId`, and `createdAt` are immutable after creation. `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
5. **Strict Schema & Bounds**: All strings enforce exact `minLength`/`maxLength` from `firebase-blueprint.json`, `amount` must be a positive number (`> 0`), `type` must be `'DUE'` or `'PAID'`, and unknown/shadow fields are rejected via `hasAll` + `hasOnly` and `affectedKeys().hasOnly(...)`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated Read/List**: `GET /shops/uidA/customers` with `auth = null`.
2. **Cross-Tenant Read**: `GET /shops/uidA/customers/cust_1` authenticated as `uidB`.
3. **Unverified Email Write**: `CREATE /shops/uidA/customers/cust_1` with `auth.uid = uidA` and `email_verified = false`.
4. **Owner Spoofing**: `CREATE /shops/uidA/customers/cust_1` with `ownerUid = "uidB"` while authenticated as `uidA`.
5. **Shadow / Ghost Field Injection**: `CREATE /shops/uidA/customers/cust_1` including extra field `isAdmin: true`.
6. **Oversized Document ID Poisoning**: `CREATE /shops/uidA/customers/invalid!id` or 200-char ID violating `^[a-zA-Z0-9_\-]+$`.
7. **Oversized String DoS**: `CREATE /shops/uidA/customers/cust_1` with `name` of 500 characters (`> 120`).
8. **Invalid Amount / Negative Value**: `CREATE /shops/uidA/transactions/tx_1` with `amount: -50` or `amount: 0`.
9. **Invalid Enum Value**: `CREATE /shops/uidA/transactions/tx_1` with `type: "GIFT"`.
10. **Orphaned Transaction**: `CREATE /shops/uidA/transactions/tx_1` referencing nonexistent `customerDocId: "missing_cust"`.
11. **Client Timestamp Forgery**: `CREATE /shops/uidA/customers/cust_1` with client-supplied `createdAt` not equal to `request.time`.
12. **Immutable Field Tampering on Update**: `UPDATE /shops/uidA/customers/cust_1` changing `createdAt` or `ownerUid` or `docId`.
