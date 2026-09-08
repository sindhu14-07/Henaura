# Architecture: System Overview

## 📌 High-Level Architecture

Henaura is structured as an enterprise-grade full-stack monorepo featuring a decoupled React Single-Page Application (SPA) frontend, a stateless Express REST API backend, a PostgreSQL relational datastore, and background worker jobs.

```mermaid
graph TB
    subgraph Client Tier ["Client Tier (Browser / Mobile Web)"]
        ReactApp["React 18 + Vite SPA<br/>(Tailwind CSS, React Query, React Hook Form)"]
    end

    subgraph Edge ["Edge / Network"]
        CORS["CORS & Rate Limiting<br/>(100 req/15min)"]
    end

    subgraph AppTier ["Application Tier (Node.js 20 / Express 5)"]
        AuthMid["JWT Auth & Role Guard<br/>(Admin, Manager, Worker)"]
        IdempMid["Idempotency Filter<br/>(UUIDv4 Keys)"]
        Routes["REST API Controllers<br/>(/customers, /transactions, /reports, etc.)"]
        Services["Business Services<br/>• balanceService (Atomic FIFO)<br/>• notificationService (DND / Dedup)<br/>• auditService"]
        Cron["Background Schedulers (node-cron)<br/>• Daily Overdue @ 07:00 IST<br/>• Weekly Reminder @ Mon 08:00 IST"]
    end

    subgraph DataTier ["Data Tier (PostgreSQL 16)"]
        PrismaORM["Prisma ORM Client"]
        PostgresDB[("PostgreSQL Database<br/>• transactions<br/>• customers & balances<br/>• audit_logs<br/>• notifications")]
    end

    subgraph ExternalServices ["External Communications"]
        WhatsAppAPI["Meta WhatsApp Business Cloud API"]
        TwilioSMS["Twilio Programmable SMS API"]
    end

    ReactApp -->|HTTPS / JSON REST| CORS
    CORS --> AuthMid
    AuthMid --> IdempMid
    IdempMid --> Routes
    Routes --> Services
    Cron --> Services
    Services --> PrismaORM
    PrismaORM --> PostgresDB
    Services --> WhatsAppAPI
    Services --> TwilioSMS
```

---

## 🧱 Component Responsibilities

### 1. Web Frontend (`apps/web`)
- **Technology:** React 18, Vite, Tailwind CSS, Lucide Icons, TanStack React Query v5.
- **Client State:** React Query manages server state caching, background invalidation, and optimistic UI updates.
- **Auth Context:** Stores short-lived access tokens in memory and user profile metadata in localStorage.
- **Document Export:** Integrates `@react-pdf/renderer` for client-side PDF statements and native browser blob streaming for Excel sheets.

### 2. Backend API (`apps/api`)
- **Technology:** Node.js 20 LTS, Express 5, Prisma ORM, bcrypt, jsonwebtoken, ExcelJS, node-cron.
- **Stateless Design:** Access tokens verify cryptographically via symmetric secrets (`JWT_ACCESS_SECRET`); refresh tokens are rotated.
- **Transactional Consistency:** Every balance mutation executes inside `prisma.$transaction`.
- **Background Cron:** Schedulers run in the same runtime process, executing daily overdue scanning and reminder dispatch.

### 3. Database Layer (`PostgreSQL 16`)
- Relational schema with foreign key constraints, unique indexes, and decimal precision (`Decimal(12, 2)`).
- Table naming follows clean snake_case convention (`transactions`, `customer_balances`, `audit_logs`, `necc_rates`).

---

## 🔒 Transactional Integrity & Concurrency

When recording sales or payments, Henaura guarantees complete data integrity through transactional boundaries:

```mermaid
sequenceDiagram
    participant API as Transaction Controller
    participant DB as PostgreSQL (Prisma $transaction)

    API->>DB: BEGIN TRANSACTION (SERIALIZABLE / READ COMMITTED)
    API->>DB: INSERT INTO transactions (...)
    API->>DB: SELECT * FROM transactions WHERE customer_id = $1 AND is_void = false
    Note over API,DB: Recomputes Balance & FIFO Oldest Unpaid Date
    API->>DB: UPSERT INTO customer_balances (...)
    API->>DB: COMMIT TRANSACTION
    Note over API,DB: If any query fails, the entire write rolls back automatically!
```

---

## 🌐 Network & Deployment Topology

- In local development, the Vite server runs on port `5173`, proxying API calls to Express on port `3000`.
- In production, both containers sit behind an NGINX reverse proxy or cloud load balancer providing SSL/TLS termination.
- Database connections use connection pooling managed by Prisma.
