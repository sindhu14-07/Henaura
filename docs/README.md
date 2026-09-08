# 🥚 Henaura Documentation & Knowledge Wiki

Welcome to the central documentation and engineering wiki for **Henaura (Muttai)** — an enterprise-grade Egg Distribution Management System tailored for egg wholesale and distribution operations in Coimbatore, Tamil Nadu.

This wiki is designed for software engineers, product managers, system administrators, and business operators to understand every facet of the system, from core domain concepts to low-level technical implementations.

---

## 📚 Wiki Directory Structure

```
docs/
├── README.md                                # Wiki Index & System Overview (this file)
│
├── features/                                # Detailed Feature Specifications & Manuals
│   ├── 01-sales-management.md               # Sales recording, tray calculations, NECC rates
│   ├── 02-payment-collection.md             # Multi-mode payments, advances, receipts
│   ├── 03-customer-management.md            # Customer directory, credit limits, ledgers, PDFs
│   ├── 04-necc-rates.md                     # Daily NECC market rate management & history
│   ├── 05-balance-and-fifo-overdue.md       # Atomic balances & FIFO unpaid invoice engine
│   ├── 06-notifications-and-alerts.md       # WhatsApp & SMS pipeline, DND, dedup, retries
│   ├── 07-automated-cron-jobs.md            # Daily overdue checks & weekly payment reminders
│   ├── 08-reports-and-analytics.md          # Sales, collections, overdue reports, Excel exports
│   ├── 09-security-rbac-and-audit.md        # JWT auth, role permissions, voiding, idempotency
│   └── 10-system-configuration-and-settings.md # Overdue rules, company profile, user administration
│
├── architecture/                            # Technical Architecture & Internal Systems
│   ├── system-overview.md                   # Full-stack architecture, components & data flows
│   ├── database-schema.md                   # Complete PostgreSQL/Prisma data dictionary & ERD
│   └── api-reference.md                     # Comprehensive REST API endpoint reference
│
└── wiki/                                    # Operational & Developer Guides
    ├── developer-onboarding.md              # Local environment setup, seeding, and tooling
    ├── deployment-and-devops.md             # Production Docker, secrets, backup & PM2
    └── troubleshooting-and-faq.md           # Debugging guides, FAQs, and edge-case runbooks
```

---

## 🎯 Business Domain Context

In the commercial egg distribution industry in Tamil Nadu:
1. **Daily Dynamic Pricing:** Egg prices fluctuate daily based on the **NECC (National Egg Coordination Committee)** declared rates.
2. **Tray-Based Units:** Wholesale eggs are bought and sold primarily in **trays** (1 tray = 30 eggs).
3. **Credit & Collection Cycle:** Retail bakeries, grocery stores, and restaurants purchase on rolling credit. Maintaining strict credit limits and calculating **FIFO (First-In, First-Out)** overdue age is vital to avoid bad debts.
4. **Instant Receipts & Reminders:** Customers expect immediate digital confirmation upon payment (WhatsApp/SMS) and timely reminders before crossing overdue thresholds.

---

## ⚡ Quick Navigation

### By Role

| Role | Relevant Wiki Sections |
|---|---|
| **New Developers** | [Developer Onboarding](file:///d:/henaura/Henaura/docs/wiki/developer-onboarding.md) • [System Overview](file:///d:/henaura/Henaura/docs/architecture/system-overview.md) • [Database Schema](file:///d:/henaura/Henaura/docs/architecture/database-schema.md) |
| **Backend Engineers** | [API Reference](file:///d:/henaura/Henaura/docs/architecture/api-reference.md) • [Balance & FIFO Engine](file:///d:/henaura/Henaura/docs/features/05-balance-and-fifo-overdue.md) • [Security & Audit](file:///d:/henaura/Henaura/docs/features/09-security-rbac-and-audit.md) |
| **Frontend Engineers** | [Customer Management](file:///d:/henaura/Henaura/docs/features/03-customer-management.md) • [Sales Management](file:///d:/henaura/Henaura/docs/features/01-sales-management.md) • [Reports](file:///d:/henaura/Henaura/docs/features/08-reports-and-analytics.md) |
| **System Administrators** | [Deployment & DevOps](file:///d:/henaura/Henaura/docs/wiki/deployment-and-devops.md) • [System Config](file:///d:/henaura/Henaura/docs/features/10-system-configuration-and-settings.md) • [Troubleshooting](file:///d:/henaura/Henaura/docs/wiki/troubleshooting-and-faq.md) |
| **Business Operations** | [NECC Rates](file:///d:/henaura/Henaura/docs/features/04-necc-rates.md) • [Payment Collection](file:///d:/henaura/Henaura/docs/features/02-payment-collection.md) • [Notifications](file:///d:/henaura/Henaura/docs/features/06-notifications-and-alerts.md) |

---

## 🔑 Core Technical Specifications

- **Monorepo Structure:** `apps/api` (Express 5 + Prisma ORM) and `apps/web` (React 18 + Vite + Tailwind CSS).
- **Database:** PostgreSQL 16 with transactional balance recalculation and complete audit trails.
- **Security:** JWT authentication with access token rotation, 12-round bcrypt hashes, and role-based route middleware.
- **Resilience:** Idempotency keys (`UUIDv4`) on all financial writes to guarantee zero duplicate charges from flaky connections.
