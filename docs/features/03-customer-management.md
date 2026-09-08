# Feature 03: Customer Management & Ledger

## 📌 Overview
The **Customer Management** module acts as the Single Source of Truth (SSOT) for all business client data. It maintains client contact details, geographic territory, credit limits, account status, live running ledgers, and document generation (PDF Statements and Excel ledgers).

---

## 👤 Customer Data Model & Attributes

```mermaid
classDiagram
    class Customer {
        +String id (UUID)
        +String name
        +String phone (Unique)
        +String location
        +String address
        +Decimal maxBalanceLimit
        +Boolean isActive
        +String notes
        +DateTime createdAt
        +DateTime updatedAt
    }

    class CustomerBalance {
        +String id
        +String customerId
        +Decimal balance
        +DateTime lastSaleDate
        +DateTime lastPaymentDate
        +DateTime oldestUnpaidDate
        +DateTime updatedAt
    }

    Customer "1" -- "1" CustomerBalance : maintains
```

### Key Field Specifications
- **`phone`:** Normalized Indian mobile number (e.g. `+919876543210` or `9876543210`). Unique constraint enforced across active & inactive records.
- **`maxBalanceLimit`:** Credit threshold in Indian Rupees (₹). If set to `0.00`, credit is unlimited.
- **`isActive`:** Soft delete flag. Inactive customers are hidden from standard dropdowns and cannot receive new sales, but their historical ledgers are retained.

---

## 📜 Ledger Calculation & Running Balances

The customer ledger `/api/customers/:id/ledger` calculates a mathematically precise running balance for every chronological event:

```
Starting from chronologically oldest transaction:
Running Balance = 0

For each transaction T in order of date asc:
   If T.type == 'SALE':
      Running Balance += T.saleTotal
   Else if T.type == 'PAYMENT':
      Running Balance -= T.amount
```

### Pagination Support with Balance Preservation
When accessing page 2, 3, etc., the API automatically queries all historical transactions prior to the current pagination `skip` window and pre-accumulates the opening balance. This ensures that the `runningBalance` column in paginated views always remains accurate.

---

## 📄 Statements & Document Export

### 1. PDF Statement Export (`@react-pdf/renderer`)
- Customers frequently request an official statement of accounts for their accountants or audit checks.
- Generates an **A4 PDF Statement** on the client side without requiring third-party PDF rendering microservices:
  - Header: Business branding, registered address, GSTIN, and phone number.
  - Customer Metadata: Name, phone, and delivery locality.
  - Formatted Transaction Table: Date, Type, Trays, Effective Rate, Amount, Running Balance.
  - Footer: Overall net balance summary with `(Advance)` indicator if balance < 0.

### 2. Excel Ledger Export (`ExcelJS`)
- Endpoint: `/api/reports/export/excel?customerId=<id>&startDate=<d>&endDate=<d>`
- Exports a formatted `.xlsx` workbook:
  - Column styling with native Indian Rupee currency format: `₹#,##0.00`.
  - Date formatting: `YYYY-MM-DD`.
  - Summary row with aggregated balance formulas.

---

## 🚦 Color Coding & Visual Status

The system uses standard visual indicators across all customer cards and tables:

| Visual Pill | Condition | Business Meaning |
|---|---|---|
| 🟢 **Green (Advance)** | `balance < 0` | Customer has paid in advance. Credit is in their favor. |
| 🔵 **Blue (Clear / Zero)** | `balance == 0` | Account settled. Zero outstanding. |
| ⚪ **Neutral / Normal** | `0 < balance <= 0.7 * limit` | Healthy outstanding credit within safe limits. |
| 🟠 **Orange (Near Limit)** | `balance > 0.7 * limit` | Approaching credit limit (>70% utilized). Caution advised. |
| 🔴 **Red (Limit Exceeded)**| `balance > limit` (where limit > 0) | Over-limit. New sales should require manager authorization. |

---

## 🛠️ API Specification

### 1. List Customers
- **GET** `/api/customers?page=1&limit=20&search=bhavani&isActive=true&sortBy=name&sortOrder=asc`
- Supports full-text search against `name`, `phone`, and `location`.

### 2. Get Single Customer 360
- **GET** `/api/customers/:id`
- Returns customer details joined with `CustomerBalance`.

### 3. Get Ledger
- **GET** `/api/customers/:id/ledger?startDate=2026-08-01&endDate=2026-09-08&page=1&limit=50`
- Returns chronological transactions with calculated `runningBalance`.

### 4. Create Customer
- **POST** `/api/customers`
- **Auth:** `ADMIN`, `MANAGER`
- Automatically initializes a zeroed `CustomerBalance` record inside the same operation.

### 5. Update Customer
- **PUT** `/api/customers/:id`
- **Auth:** `ADMIN`, `MANAGER`

### 6. Delete Customer
- **DELETE** `/api/customers/:id`
- **Auth:** `ADMIN` only.
- **Safety Constraint:** If `transaction.count({ where: { customerId } }) > 0`, deletion is rejected with HTTP 409 Conflict. The customer must be deactivated instead to maintain financial audit integrity.
