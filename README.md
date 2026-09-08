# 🥚 Henaura — Egg Distribution Management System

A full-stack production-ready web application for managing egg distribution operations in Coimbatore, Tamil Nadu.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite, Tailwind CSS, React Hook Form, Zod, React Query |
| Backend | Node.js 20 + Express 5, Prisma ORM, node-cron |
| Database | PostgreSQL 16 |
| Auth | JWT (access 15m, refresh 7d, rotation) + bcrypt (12 rounds) |
| Excel | ExcelJS |
| Notifications | Twilio SMS + Meta WhatsApp Business API |

## Quick Start

### Prerequisites
- Node.js 20+
- PostgreSQL 16+
- npm 9+

### 1. Clone & Install
```bash
git clone <repo-url>
cd HenAura
npm install
```

### 2. Configure Environment
```bash
cp .env.example apps/api/.env
# Edit apps/api/.env with your database URL and secrets
```

### 3. Database Setup
```bash
cd apps/api
npx prisma migrate dev --name init
npx prisma generate
npm run db:seed
```

### 4. Run Development Servers
```bash
# From root directory
npm run dev
```

This starts:
- **API** at `http://localhost:3000`
- **Web** at `http://localhost:5173`

### Default Login
- **Email:** admin@muttai.com
- **Password:** Admin@1234

## Project Structure

```
/apps
  /api                    # Express backend
    /src
      /routes             # API route handlers
      /middleware          # Auth, validation, idempotency
      /services           # Balance, audit, notification logic
      /jobs               # Cron jobs (overdue, reminders)
      /utils              # Helpers, Zod validators
    /prisma
      schema.prisma       # Database schema
      seed.js             # Seed data
  /web                    # React frontend
    /src
      /components         # Shared UI components
      /pages              # Route-level pages (10 screens)
      /services           # API client with JWT refresh
      /store              # Auth context
      /utils              # Formatting helpers
```

## Features

### Core
- 🥚 **Sales Entry** — Trays × NECC rate with adjustment
- 💰 **Payment Recording** — Multiple modes (Cash, UPI, Cheque, Bank Transfer)
- 📊 **Dashboard** — Real-time metrics, overdue alerts, quick actions
- 👥 **Customer Management** — Search, filter, ledger, balance tracking

### Business Logic
- ⚖️ **Atomic Balance** — Recomputed transactionally on every write
- 🔄 **FIFO Overdue** — Oldest unpaid invoice tracking
- 🔔 **Notifications** — WhatsApp + SMS with DND window, daily dedup, retry
- ⏰ **Cron Jobs** — Daily overdue check (07:00 IST), weekly reminders (Mon 08:00)

### Security
- 🔐 **JWT with rotation** — Single-use refresh tokens, reuse detection
- 🛡️ **Role-based access** — ADMIN, MANAGER, WORKER with API middleware
- 🚦 **Rate limiting** — 100 req/15min on auth endpoints
- 🆔 **Idempotency** — UUID-based transaction deduplication (24h window)

### Reports
- 📈 Sales & Payment summaries with date filtering
- 💳 Outstanding balances report
- ⏳ Overdue customers report
- 📥 Excel export with ₹ formatting

## API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | /api/auth/login | Public | Login |
| POST | /api/auth/refresh | Public | Refresh token |
| GET | /api/dashboard | All | Dashboard metrics |
| GET/POST | /api/customers | Auth | Customer CRUD |
| GET | /api/customers/:id/ledger | Auth | Transaction ledger |
| POST | /api/transactions/sale | Auth | Create sale |
| POST | /api/transactions/payment | Auth | Record payment |
| POST | /api/transactions/:id/void | Admin/Mgr | Void transaction |
| GET/POST | /api/necc-rates | Auth | NECC rate management |
| GET | /api/reports/* | Admin/Mgr | Reports |
| GET/POST/PUT | /api/users | Admin | User management |
| GET/PUT | /api/config | Admin | System settings |

## Color Coding

| Color | Meaning |
|-------|---------|
| 🔴 Red | Overdue / Limit exceeded |
| 🟠 Orange | Balance > 70% of limit |
| 🟢 Green | Advance balance / On-time |
| 🔵 Blue | Neutral / Informational |

## 📖 Documentation & Knowledge Wiki

Comprehensive documentation, architecture deep dives, feature specifications, and operational runbooks are available in the **[docs/](docs/README.md)** directory:

- **[Wiki Index & Overview](docs/README.md)**
- **[Feature Specifications](docs/features/)**:
  - [01. Sales Entry & Tray Pricing](docs/features/01-sales-management.md)
  - [02. Payment Recording & Advances](docs/features/02-payment-collection.md)
  - [03. Customer Directory, Ledgers & PDF Statements](docs/features/03-customer-management.md)
  - [04. NECC Daily Market Rates](docs/features/04-necc-rates.md)
  - [05. Atomic Balance & FIFO Overdue Engine](docs/features/05-balance-and-fifo-overdue.md)
  - [06. WhatsApp & SMS Notifications Pipeline](docs/features/06-notifications-and-alerts.md)
  - [07. Automated Background Cron Jobs](docs/features/07-automated-cron-jobs.md)
  - [08. Reports, Business Analytics & Excel Exports](docs/features/08-reports-and-analytics.md)
  - [09. Security, RBAC, Idempotency & Audit Trails](docs/features/09-security-rbac-and-audit.md)
  - [10. System Configuration & Staff Administration](docs/features/10-system-configuration-and-settings.md)
- **[Architecture & Technical Guides](docs/architecture/)**:
  - [System Overview & Component Topology](docs/architecture/system-overview.md)
  - [Database Schema & Data Dictionary](docs/architecture/database-schema.md)
  - [Complete REST API Reference](docs/architecture/api-reference.md)
- **[Developer & Operations Wiki](docs/wiki/)**:
  - [Developer Onboarding & Local Setup](docs/wiki/developer-onboarding.md)
  - [Deployment, DevOps & NGINX Guide](docs/wiki/deployment-and-devops.md)
  - [Troubleshooting Runbook & FAQ](docs/wiki/troubleshooting-and-faq.md)

## License

Private — Internal business use only.
