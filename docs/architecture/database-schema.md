# Architecture: Database Schema & Data Dictionary

## 📌 Overview
Henaura uses **PostgreSQL 16** managed via **Prisma ORM**. The schema is optimized for transactional reliability, strict decimal precision for financial figures, indexed queries for high-speed reporting, and complete audit logging.

Schema definition file: [apps/api/prisma/schema.prisma](file:///d:/henaura/Henaura/apps/api/prisma/schema.prisma).

---

## 🗄️ Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    User ||--o{ Transaction : "creates"
    User ||--o{ Transaction : "voids"
    User ||--o{ AuditLog : "triggers"
    Customer ||--|| CustomerBalance : "owns"
    Customer ||--o{ Transaction : "participates in"
    Customer ||--o{ Notification : "receives"

    User {
        String id PK
        String name
        String email UK
        String phone UK
        String passwordHash
        Role role
        Boolean isActive
        DateTime createdAt
        DateTime updatedAt
    }

    Customer {
        String id PK
        String name
        String phone UK
        String location
        String address
        Decimal maxBalanceLimit
        Boolean isActive
        String notes
        DateTime createdAt
        DateTime updatedAt
    }

    CustomerBalance {
        String id PK
        String customerId FK,UK
        Decimal balance
        Date lastSaleDate
        Date lastPaymentDate
        Date oldestUnpaidDate
        DateTime updatedAt
    }

    Transaction {
        String id PK
        String customerId FK
        TransactionType type
        Date date
        Int trays
        Decimal neccRate
        Decimal rateAdjustment
        Decimal effectiveRate
        Decimal saleTotal
        Decimal amount
        PaymentMode paymentMode
        String referenceNo
        Boolean isVoid
        String voidReason
        String voidedById FK
        DateTime voidedAt
        String idempotencyKey UK
        String notes
        String createdById FK
        DateTime createdAt
        DateTime updatedAt
    }

    NeccRate {
        String id PK
        Date date UK
        Decimal rate
        String source
        DateTime createdAt
        DateTime updatedAt
    }

    Notification {
        String id PK
        String customerId FK
        NotificationType type
        NotificationChannel channel
        NotificationStatus status
        String message
        String recipient
        Int retryCount
        DateTime sentAt
        String failReason
        DateTime createdAt
    }

    AuditLog {
        String id PK
        String userId FK
        String action
        String entity
        String entityId
        Json oldValue
        Json newValue
        String ipAddress
        DateTime createdAt
    }

    SystemConfig {
        String id PK
        String key UK
        String value
        DateTime updatedAt
    }
```

---

## 📋 Data Dictionary

### 1. `users` Table
Stores operational staff, drivers, accountants, and administrators.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | Primary Key, default UUIDv4 | Unique User ID |
| `name` | `VARCHAR` | NOT NULL | Full staff member name |
| `email` | `VARCHAR` | UNIQUE, NOT NULL | Login email (case-insensitive) |
| `phone` | `VARCHAR` | UNIQUE, NOT NULL | Staff mobile phone |
| `passwordHash` | `VARCHAR` | NOT NULL | Bcrypt hash (12 cost factor) |
| `role` | `ENUM` | NOT NULL, default `WORKER` | `ADMIN`, `MANAGER`, or `WORKER` |
| `isActive` | `BOOLEAN` | NOT NULL, default `true` | Account active flag (soft deactivation) |
| `createdAt` | `TIMESTAMP` | NOT NULL, default `now()` | Account creation time |
| `updatedAt` | `TIMESTAMP` | NOT NULL, updated automatically | Last update timestamp |

**Indexes:** `[email]`, `[role]`.

---

### 2. `customers` Table
Stores wholesale egg buyer records.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | Primary Key | Unique Customer ID |
| `name` | `VARCHAR` | NOT NULL | Business or contact name (e.g. Kavitha Bakery) |
| `phone` | `VARCHAR` | UNIQUE, NOT NULL | Mobile number for WhatsApp & SMS |
| `location` | `VARCHAR` | NULLABLE | Locality / Town (e.g. RS Puram, Gandhipuram) |
| `address` | `VARCHAR` | NULLABLE | Full physical delivery address |
| `maxBalanceLimit`| `DECIMAL(12,2)`| NOT NULL, default `0.00` | Credit limit in ₹ (`0` = no limit) |
| `isActive` | `BOOLEAN` | NOT NULL, default `true` | Active status flag |
| `notes` | `TEXT` | NULLABLE | Operational delivery preferences |
| `createdAt` | `TIMESTAMP` | NOT NULL, default `now()` | Timestamp created |
| `updatedAt` | `TIMESTAMP` | NOT NULL, auto | Timestamp updated |

**Indexes:** `[phone]`, `[name]`, `[isActive]`.

---

### 3. `customer_balances` Table
Maintains the materialized balance cache for fast querying and overdue calculations.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | Primary Key | Unique Balance Record ID |
| `customerId` | `UUID` | UNIQUE, Foreign Key -> `customers.id` | One-to-one link to customer |
| `balance` | `DECIMAL(12,2)`| NOT NULL, default `0.00` | Net outstanding (Positive = debt, Negative = advance) |
| `lastSaleDate` | `DATE` | NULLABLE | Date of most recent non-voided sale |
| `lastPaymentDate`| `DATE` | NULLABLE | Date of most recent non-voided payment |
| `oldestUnpaidDate`| `DATE` | NULLABLE | Earliest non-voided sale not covered by payments (FIFO) |
| `updatedAt` | `TIMESTAMP` | NOT NULL, auto | Last balance recomputation time |

---

### 4. `transactions` Table
The immutable financial ledger recording every sale and payment event.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | Primary Key | Transaction ID |
| `customerId` | `UUID` | NOT NULL, FK -> `customers.id` | Target customer |
| `type` | `ENUM` | NOT NULL | `SALE` or `PAYMENT` |
| `date` | `DATE` | NOT NULL | Business transaction date (UTC Date) |
| `trays` | `INTEGER` | NULLABLE (Sale only) | Egg trays (30 eggs/tray) |
| `neccRate` | `DECIMAL(12,2)`| NULLABLE (Sale only) | Daily NECC benchmark rate per tray |
| `rateAdjustment`| `DECIMAL(12,2)`| NULLABLE, default `0.00` | Customer discount / premium |
| `effectiveRate` | `DECIMAL(12,2)`| NULLABLE (Sale only) | `neccRate + rateAdjustment` |
| `saleTotal` | `DECIMAL(12,2)`| NULLABLE (Sale only) | `trays * effectiveRate` |
| `amount` | `DECIMAL(12,2)`| NULLABLE (Payment only) | Settled amount in ₹ |
| `paymentMode` | `ENUM` | NULLABLE (Payment only) | `CASH`, `UPI`, `CHEQUE`, `BANK_TRANSFER`, `OTHER` |
| `referenceNo` | `VARCHAR` | NULLABLE | Cheque No, UPI UTR, or bank ref |
| `isVoid` | `BOOLEAN` | NOT NULL, default `false` | Soft-void flag |
| `voidReason` | `VARCHAR` | NULLABLE | Reason entered when voiding |
| `voidedById` | `UUID` | NULLABLE, FK -> `users.id` | User who voided transaction |
| `voidedAt` | `TIMESTAMP` | NULLABLE | Void timestamp |
| `idempotencyKey`| `VARCHAR` | UNIQUE, NULLABLE | Client-supplied deduplication key |
| `notes` | `TEXT` | NULLABLE | Delivery / Payment notes |
| `createdById` | `UUID` | NOT NULL, FK -> `users.id` | User who created record |
| `createdAt` | `TIMESTAMP` | NOT NULL, default `now()` | Record creation timestamp |
| `updatedAt` | `TIMESTAMP` | NOT NULL, auto | Record update timestamp |

**Indexes:** `[customerId]`, `[type]`, `[date]`, `[customerId, date]`, `[isVoid]`, `[idempotencyKey]`.

---

### 5. `necc_rates` Table
Historical and current market benchmark prices.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | Primary Key | Record ID |
| `date` | `DATE` | UNIQUE, NOT NULL | Calendar date of the market rate |
| `rate` | `DECIMAL(12,2)`| NOT NULL | NECC tray price in ₹ |
| `source` | `VARCHAR` | NULLABLE, default `"manual"` | Origin source (`manual`, `api`, etc.) |
| `createdAt` | `TIMESTAMP` | NOT NULL, default `now()` | Creation timestamp |
| `updatedAt` | `TIMESTAMP` | NOT NULL, auto | Update timestamp |

**Indexes:** `[date]`.

---

### 6. `notifications` Table
Log of all outbound alerts and receipts.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | Primary Key | Notification record ID |
| `customerId` | `UUID` | NOT NULL, FK -> `customers.id` | Recipient customer |
| `type` | `ENUM` | NOT NULL | `BALANCE_EXCEEDED`, `OVERDUE`, `WEEKLY_REMINDER`, `PAYMENT_RECEIVED` |
| `channel` | `ENUM` | NOT NULL | `WHATSAPP` or `SMS` |
| `status` | `ENUM` | NOT NULL, default `QUEUED` | `QUEUED`, `SENT`, `FAILED`, `SKIPPED` |
| `message` | `TEXT` | NOT NULL | Exact text body dispatched |
| `recipient` | `VARCHAR` | NOT NULL | E.164 phone number |
| `retryCount` | `INTEGER` | NOT NULL, default `0` | Number of retries attempted |
| `sentAt` | `TIMESTAMP` | NULLABLE | Successful delivery timestamp |
| `failReason` | `TEXT` | NULLABLE | Error message if failed / skipped |
| `createdAt` | `TIMESTAMP` | NOT NULL, default `now()` | Time created |

**Indexes:** `[customerId]`, `[type, createdAt]`, `[status]`.

---

### 7. `audit_logs` Table
Tamper-evident record of all write actions.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | Primary Key | Audit ID |
| `userId` | `UUID` | NOT NULL, FK -> `users.id` | Actor who performed action |
| `action` | `VARCHAR` | NOT NULL | `LOGIN`, `CREATE`, `UPDATE`, `VOID`, etc. |
| `entity` | `VARCHAR` | NOT NULL | `Transaction`, `Customer`, `User`, etc. |
| `entityId` | `VARCHAR` | NULLABLE | Target record ID |
| `oldValue` | `JSONB` | NULLABLE | Previous record state |
| `newValue` | `JSONB` | NULLABLE | Modified record state |
| `ipAddress` | `VARCHAR` | NULLABLE | Client IP address |
| `createdAt` | `TIMESTAMP` | NOT NULL, default `now()` | Timestamp of event |

**Indexes:** `[userId]`, `[entity, entityId]`, `[createdAt]`.

---

### 8. `system_config` Table
Dynamic runtime key-value business parameters.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `UUID` | Primary Key | Config ID |
| `key` | `VARCHAR` | UNIQUE, NOT NULL | Setting key (e.g. `overdueDays`) |
| `value` | `VARCHAR` | NOT NULL | Serialized setting value |
| `updatedAt` | `TIMESTAMP` | NOT NULL, auto | Last updated timestamp |
