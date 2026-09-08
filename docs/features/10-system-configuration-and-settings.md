# Feature 10: System Configuration & User Administration

## 📌 Overview
The **System Configuration & Administration** module allows system administrators to manage global business operating parameters, configure overdue thresholds, and administer staff user accounts with role-based access.

---

## ⚙️ Dynamic System Configuration (`system_config`)

Rather than hardcoding business rules into static files or environment variables that require server restarts, Henaura maintains dynamic key-value settings in the `system_config` table.

```prisma
model SystemConfig {
  id        String   @id @default(uuid())
  key       String   @unique
  value     String
  updatedAt DateTime @updatedAt

  @@map("system_config")
}
```

### Configurable Settings Dictionary

| Key | Type | Default | Description | Impacted Subsystems |
|---|---|---|---|---|
| `overdueDays` | Integer | `30` | Number of days after which an unpaid balance is considered overdue. | Daily Overdue Cron, Overdue Reports, Dashboard Metrics |
| `defaultMaxBalanceLimit` | Number | `0` | Default credit limit applied when creating new customers (`0` = no limit). | Customer Onboarding |
| `businessName` | String | `Muttai Distributors` | Company name printed on invoices, PDFs, and WhatsApp/SMS templates. | PDF Statements, Notification Templates, Excel Exports |
| `businessPhone`| String | `+919876543210` | Official support contact number included in alerts. | SMS/WhatsApp Receipts, Customer Statements |
| `businessAddress`| String | `Coimbatore, Tamil Nadu` | Registered business address for statements. | PDF Statements |

### API Endpoints
- **`GET /api/config`**: Returns a key-value dictionary of all system configuration entries.
- **`PUT /api/config`**: Upserts a specific key-value configuration. Requires `ADMIN` role.

---

## 👥 User Administration & Provisioning

User accounts represent staff members logging into the web app or API.

### User Roles
- **`ADMIN`** (Owner / Tech Lead)
- **`MANAGER`** (Office Accountant / Shift Supervisor)
- **`WORKER`** (Field Delivery Personnel)

### User Model Attributes
- **`email`:** Unique corporate or staff email address (case-insensitive login).
- **`phone`:** Unique mobile phone number used for SMS alerts and account recovery.
- **`passwordHash`:** Salted bcrypt hash with **12 cost rounds**.
- **`isActive`:** Soft-delete status flag. Setting `isActive: false` terminates login capabilities immediately.

### Safe Deactivation Policy
The system prevents administrators from accidentally deactivating their own account (`req.params.id === req.user.id`). User deletion is implemented as account deactivation (`isActive: false`) to ensure foreign key integrity across audit logs and transactions created by that staff member.

---

## 💻 Frontend Implementation Guide

### 1. System Settings Page
- **Route:** `/settings`
- **Source Component:** [apps/web/src/pages/SystemSettings.jsx](file:///d:/henaura/Henaura/apps/web/src/pages/SystemSettings.jsx)
- **Permissions:** Restricted to `ADMIN` role via `<ProtectedRoute roles={['ADMIN']}>`.
- Allows modifying `overdueDays` with instant UI toast feedback.

### 2. User Management Page
- **Route:** `/users`
- **Source Component:** [apps/web/src/pages/UserManagement.jsx](file:///d:/henaura/Henaura/apps/web/src/pages/UserManagement.jsx)
- **Permissions:** Restricted to `ADMIN` role.
- **Features:**
  - Staff directory listing with role badges.
  - "Add New User" modal with input validation (name, email, phone, role selector, password).
  - "Edit User" modal for modifying phone, role, or resetting password.
  - "Deactivate User" confirmation modal.
