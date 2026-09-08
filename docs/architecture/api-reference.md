# Architecture: REST API Reference

## 📌 Base URL & Conventions
- **Development Base URL:** `http://localhost:3000/api`
- **Standard Response Envelope:** All JSON responses conform to the following schema:

```json
{
  "success": true,
  "data": { ... },
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 45,
    "totalPages": 3
  }
}
```

- **Standard Error Envelope:**
```json
{
  "success": false,
  "error": {
    "message": "Human readable error description",
    "details": { ... }
  }
}
```

---

## 🔑 Authentication Headers
Except for `/api/auth/login` and `/api/auth/refresh`, all endpoints require:
```http
Authorization: Bearer <access_token>
```

When writing financial entries (`/api/transactions/sale`, `/api/transactions/payment`), clients may pass:
```http
Idempotency-Key: <UUID-v4>
```

---

## 📚 API Endpoints Catalogue

### 1. Authentication (`/api/auth`)

| Method | Path | Auth | Roles | Description |
|---|---|---|---|---|
| `POST` | `/api/auth/login` | Public | None | Exchange email & password for access & refresh tokens. |
| `POST` | `/api/auth/refresh` | Public | None | Rotate refresh token and get a new access token. |
| `POST` | `/api/auth/logout` | Bearer | All | Revoke active refresh token. |
| `GET` | `/api/auth/me` | Bearer | All | Fetch currently logged in user profile. |

#### Login Request
```json
POST /api/auth/login
{
  "email": "admin@muttai.com",
  "password": "Admin@1234"
}
```

---

### 2. Dashboard (`/api/dashboard`)

| Method | Path | Auth | Roles | Description |
|---|---|---|---|---|
| `GET` | `/api/dashboard` | Bearer | All | Aggregated real-time metrics for the main screen. |

#### Dashboard Response
```json
{
  "success": true,
  "data": {
    "today": {
      "sales": 12,
      "trays": 450,
      "revenue": 65700.00,
      "collected": 52000.00
    },
    "outstanding": {
      "total": 142500.00,
      "overdueCount": 3
    },
    "activeCustomers": 28,
    "neccRate": 146.00,
    "weekRevenue": 384000.00
  }
}
```

---

### 3. Customers (`/api/customers`)

| Method | Path | Auth | Roles | Description |
|---|---|---|---|---|
| `GET` | `/api/customers` | Bearer | All | Search, filter, and paginate customer directory. |
| `GET` | `/api/customers/:id` | Bearer | All | Get detailed customer profile with balance. |
| `GET` | `/api/customers/:id/ledger` | Bearer | All | Get chronological ledger with running balance. |
| `POST` | `/api/customers` | Bearer | `ADMIN`, `MANAGER` | Create new customer & initialize balance. |
| `PUT` | `/api/customers/:id` | Bearer | `ADMIN`, `MANAGER` | Update customer contact, address, or limit. |
| `DELETE`| `/api/customers/:id` | Bearer | `ADMIN` | Delete customer (only if zero transactions exist). |

#### Query Parameters for `/api/customers`
- `page` (Integer, default 1)
- `limit` (Integer, default 20, max 100)
- `search` (String): matches name, phone, or location (case-insensitive)
- `isActive` (Boolean): filter active or inactive clients
- `sortBy` (String, default `'name'`)
- `sortOrder` (`'asc'` or `'desc'`)

---

### 4. Transactions (`/api/transactions`)

| Method | Path | Auth | Roles | Description |
|---|---|---|---|---|
| `POST` | `/api/transactions/sale` | Bearer | All | Record daily egg tray delivery. |
| `POST` | `/api/transactions/payment` | Bearer | All | Record payment collection (Cash, UPI, Cheque, etc.). |
| `POST` | `/api/transactions/:id/void`| Bearer | `ADMIN`, `MANAGER` | Soft-void transaction & recalculate balance. |

#### Sale Payload
```json
{
  "customerId": "UUID",
  "date": "2026-09-08",
  "trays": 40,
  "neccRate": 146.00,
  "rateAdjustment": 0,
  "notes": "Optional notes",
  "idempotencyKey": "UUID",
  "confirmDuplicate": false
}
```

#### Payment Payload
```json
{
  "customerId": "UUID",
  "date": "2026-09-08",
  "amount": 5840.00,
  "paymentMode": "UPI",
  "referenceNo": "UPI/9842104921",
  "notes": "Paid by GPay",
  "idempotencyKey": "UUID",
  "confirmAdvance": false
}
```

#### Void Payload
```json
{
  "voidReason": "Duplicate entry recorded by field driver"
}
```

---

### 5. NECC Rates (`/api/necc-rates`)

| Method | Path | Auth | Roles | Description |
|---|---|---|---|---|
| `GET` | `/api/necc-rates` | Bearer | All | List historical NECC rates. |
| `GET` | `/api/necc-rates/today` | Bearer | All | Get NECC rate for current UTC date. |
| `POST` | `/api/necc-rates` | Bearer | `ADMIN`, `MANAGER` | Upsert benchmark tray rate for date. |

---

### 6. Reports (`/api/reports`)

| Method | Path | Auth | Roles | Description |
|---|---|---|---|---|
| `GET` | `/api/reports/sales-summary` | Bearer | `ADMIN`, `MANAGER` | Invoices, trays sold, gross billing. |
| `GET` | `/api/reports/payments-summary` | Bearer | `ADMIN`, `MANAGER` | Collections, breakdown by instrument. |
| `GET` | `/api/reports/outstanding` | Bearer | `ADMIN`, `MANAGER` | Outstanding balances ranked descending. |
| `GET` | `/api/reports/overdue` | Bearer | `ADMIN`, `MANAGER` | Customers overdue beyond threshold days. |
| `GET` | `/api/reports/export/excel` | Bearer | `ADMIN`, `MANAGER` | Download styled `.xlsx` ledger workbook. |

---

### 7. User Administration (`/api/users`)

| Method | Path | Auth | Roles | Description |
|---|---|---|---|---|
| `GET` | `/api/users` | Bearer | `ADMIN` | List all staff user accounts. |
| `POST` | `/api/users` | Bearer | `ADMIN` | Provision new staff account. |
| `PUT` | `/api/users/:id` | Bearer | `ADMIN` | Update staff details, role, or reset password. |
| `DELETE`| `/api/users/:id` | Bearer | `ADMIN` | Deactivate staff account (`isActive: false`). |

---

### 8. System Configuration (`/api/config`)

| Method | Path | Auth | Roles | Description |
|---|---|---|---|---|
| `GET` | `/api/config` | Bearer | `ADMIN` | Get all system configuration keys. |
| `PUT` | `/api/config` | Bearer | `ADMIN` | Upsert setting `{ key, value }`. |
