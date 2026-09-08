# Feature 09: Security, RBAC, Idempotency & Audit Trails

## 📌 Overview
Because Henaura manages real commercial wholesale receivables, it incorporates financial-grade security safeguards:
1. Short-lived JSON Web Tokens with single-use rotating refresh tokens.
2. Role-Based Access Control (RBAC) across backend endpoints and UI routes.
3. Soft-voiding pattern preserving financial ledger history.
4. Idempotency protection to prevent double-charging.
5. Tamper-evident audit logging for all critical operations.

---

## 🔐 Authentication & Token Architecture

```mermaid
sequenceDiagram
    autonumber
    actor Client as Web Browser
    participant API as Express Auth Router
    participant DB as PostgreSQL
    participant Memory as Refresh Token Store

    Client->>API: POST /api/auth/login { email, password }
    API->>DB: Find User & verify bcrypt hash (12 rounds)
    API->>API: Generate Access Token (15m expiry)
    API->>API: Generate Refresh Token (7d expiry)
    API->>Memory: Store refreshToken -> { userId, used: false }
    API-->>Client: { accessToken, refreshToken, user }

    Note over Client,API: After 15 minutes, access token expires

    Client->>API: POST /api/auth/refresh { refreshToken }
    alt Token marked as already used (Replay attack / theft)
        API->>Memory: Revoke all refresh tokens for this user!
        API-->>Client: 401 Unauthorized (All sessions terminated)
    else Token valid and unused
        API->>Memory: Mark old refreshToken as used: true
        API->>API: Generate New Access Token & New Refresh Token
        API->>Memory: Store new refresh token
        API-->>Client: { accessToken: newAT, refreshToken: newRT }
    end
```

### Refresh Token Rotation & Theft Detection
- Every refresh token is **single-use**.
- When exchanged at `/api/auth/refresh`, the old refresh token is marked as `used: true`, and a brand new refresh token is issued.
- If an already-used token is submitted again, the system recognizes a token reuse incident (e.g. interception or token theft), immediately purges **all** active sessions for that user, and requires re-authentication.

---

## 🛡️ Role-Based Access Control (RBAC)

Henaura defines three system roles:

| Role | Business Function | Permissions Matrix |
|---|---|---|
| **`ADMIN`** | Business Owner / Managing Director | **Full Access:** User management, system configuration, voiding transactions, customer deletion, all reports, rates, and entries. |
| **`MANAGER`** | Distribution Manager / Head Accountant | **Operational Management:** Create & edit customers, record sales & payments, void transactions, manage daily NECC rates, view all financial reports. *No user provisioning or system settings.* |
| **`WORKER`** | Field Driver / Delivery Staff | **Field Operations:** Record daily sales, record collected payments, view customer directory, view NECC rates. *Cannot void transactions, view reports, or edit customers.* |

### Endpoint Authorization Matrix

| Endpoint | Method | Allowed Roles | Middleware Enforced |
|---|---|---|---|
| `/api/auth/*` | POST/GET | Public / Authenticated | `authenticate` |
| `/api/dashboard` | GET | All Authenticated | `authenticate` |
| `/api/customers` | GET | All Authenticated | `authenticate` |
| `/api/customers` | POST/PUT | `ADMIN`, `MANAGER` | `authorize('ADMIN', 'MANAGER')` |
| `/api/customers/:id` | DELETE | `ADMIN` only | `authorize('ADMIN')` |
| `/api/transactions/sale` | POST | All Authenticated | `authenticate` |
| `/api/transactions/payment`| POST | All Authenticated | `authenticate` |
| `/api/transactions/:id/void`| POST | `ADMIN`, `MANAGER` | `authorize('ADMIN', 'MANAGER')` |
| `/api/necc-rates` | POST | `ADMIN`, `MANAGER` | `authorize('ADMIN', 'MANAGER')` |
| `/api/reports/*` | GET | `ADMIN`, `MANAGER` | `authorize('ADMIN', 'MANAGER')` |
| `/api/users/*` | Any | `ADMIN` only | `authorize('ADMIN')` |
| `/api/config` | Any | `ADMIN` only | `authorize('ADMIN')` |

---

## 🆔 Idempotency Middleware

Mobile networks in rural distribution routes can be unstable. If a driver clicks "Record Payment" and their network hangs, they might tap the button again, leading to a duplicate charge.

- Every sale and payment request requires or accepts an `idempotencyKey` (`UUIDv4`).
- Before executing a transaction write, the API checks `transactions.findUnique({ where: { idempotencyKey } })`.
- If a transaction with that key already exists, the API skips the write and returns the original transaction object with HTTP 200/201.

---

## 🚫 Soft-Void Pattern (No Physical Deletes)

Financial ledgers must maintain an unalterable audit trail. Physical row deletions (`DELETE FROM transactions`) are strictly prohibited in the business logic.

When a mistake occurs (e.g. entered 500 trays instead of 50):
1. An Admin or Manager executes `POST /api/transactions/:id/void` with a mandatory `voidReason`.
2. The transaction record is updated:
   - `isVoid = true`
   - `voidReason = "Wrong quantity entered by driver"`
   - `voidedById = req.user.id`
   - `voidedAt = new Date()`
3. The atomic `recomputeBalance(tx, customerId)` runs inside the transaction, recalculating the customer's balance and FIFO overdue date without the voided amount.
4. An `AuditLog` entry is saved recording the user, old transaction state, and void reason.

---

## 📋 Comprehensive Audit Logging (`audit_logs`)

All sensitive system activities are captured in the `audit_logs` table:
- **`userId`:** Performing user ID
- **`action`:** `LOGIN`, `LOGOUT`, `CREATE`, `UPDATE`, `DELETE`, `VOID`, `UPSERT`, `UPDATE_CONFIG`, `DEACTIVATE`
- **`entity`:** `Transaction`, `Customer`, `User`, `NeccRate`, `SystemConfig`
- **`entityId`:** Target record UUID
- **`oldValue`:** JSON snapshot of record before mutation
- **`newValue`:** JSON snapshot of record after mutation
- **`ipAddress`:** Originating client IP address
- **`createdAt`:** UTC timestamp
