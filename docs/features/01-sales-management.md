# Feature 01: Sales Entry & Management

## 📌 Overview
The **Sales Entry** feature enables workers, managers, and administrators to record daily egg deliveries to customers. It handles dynamic egg pricing based on market rates, custom per-customer rate adjustments, duplicate entry detection, transactional balance updating, and credit limit compliance checks.

---

## ⚙️ Business Rules & Formulas

### 1. Pricing Formula
Eggs are sold in units of **trays** (standard wholesale packaging of 30 eggs per tray).
The sale value is computed as:

$$\text{Effective Rate} = \text{NECC Rate} + \text{Rate Adjustment}$$
$$\text{Sale Total} = \text{Trays} \times \text{Effective Rate}$$

- **NECC Rate:** Official daily egg rate declared by the National Egg Coordination Committee for the selected date. Automatically pre-filled if available in the database.
- **Rate Adjustment (₹):** Per-tray premium or discount negotiated with the customer (e.g., `-2.00` for bulk discount, `+1.50` for premium grading or transportation). Can be positive, negative, or zero. Default: `0.00`.
- **Sale Total (₹):** The net gross amount debited to the customer's ledger account.

### 2. Duplicate Sale Detection
To prevent workers from accidentally recording two deliveries for the same customer on the same date (e.g. double-tapping "Submit"):
- When a sale is submitted, the API checks for any existing non-voided `SALE` on that date for that customer.
- If found and `confirmDuplicate` is not `true`, the API returns HTTP 400 with `{ duplicateWarning: true }`.
- The web frontend displays a modal warning: *"A sale has already been recorded for this customer on this date. Are you sure you want to add another?"*
- If confirmed by the user, the request is re-sent with `confirmDuplicate: true`.

### 3. Credit Limit Enforcement & Over-limit Notifications
- Each customer can have a configured `maxBalanceLimit` (₹). A value of `0` denotes unlimited credit.
- When a sale increases the customer's outstanding balance above `maxBalanceLimit`, an automated `BALANCE_EXCEEDED` alert is triggered:
  - Sent to the customer via WhatsApp/SMS (provided time is outside DND hours).
  - An administrative alert is logged to notify business management.

---

## 🔄 Lifecycle & Transaction Flow

```mermaid
sequenceDiagram
    autonumber
    actor User as Field Worker / Admin
    participant UI as Web Frontend (SaleForm)
    participant API as Express API (/transactions/sale)
    participant DB as PostgreSQL (Prisma)
    participant Svc as Balance & Notification Service

    User->>UI: Select Customer, Date, Trays, Adjustment
    UI->>UI: Auto-fetch today's NECC Rate
    UI->>UI: Calculate Effective Rate & Total
    User->>UI: Click "Record Sale"
    UI->>API: POST /api/transactions/sale (with Idempotency-Key)
    API->>API: Validate Payload (Zod schema)
    API->>DB: Check for duplicate sale on date
    alt Duplicate detected without confirmDuplicate
        API-->>UI: 400 Bad Request { duplicateWarning: true }
        UI-->>User: Show Confirmation Dialog
    else Validated
        API->>DB: BEGIN Transaction
        API->>DB: Insert Transaction (SALE)
        API->>Svc: recomputeBalance(tx, customerId)
        Svc->>DB: Update customer_balances
        API->>DB: COMMIT Transaction
        API->>DB: Create Audit Log
        API->>Svc: Check Balance > Limit
        opt Limit Exceeded
            Svc->>DB: Queue / Send BALANCE_EXCEEDED Alert
        end
        API-->>UI: 201 Created (Formatted Transaction)
        UI-->>User: Success Notification & Redirect to Ledger
    end
```

---

## 🛠️ API Specification

### Endpoint: Create Sale
- **Method:** `POST`
- **Path:** `/api/transactions/sale`
- **Auth:** Required (`ADMIN`, `MANAGER`, `WORKER`)
- **Headers:**
  - `Authorization: Bearer <access_token>`
  - `Idempotency-Key: <uuid-v4>` (optional but enforced by web client)

#### Request Body
```json
{
  "customerId": "d4e28409-77ba-4b2a-8991-e4071ec44a30",
  "date": "2026-09-08",
  "trays": 50,
  "neccRate": 145.50,
  "rateAdjustment": -2.00,
  "notes": "Delivered to shop branch 2",
  "idempotencyKey": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
  "confirmDuplicate": false
}
```

#### Field Validation Rules
| Field | Type | Validation Rule | Description |
|---|---|---|---|
| `customerId` | UUID | Required, must exist | ID of active customer |
| `date` | String | YYYY-MM-DD, valid date | Date of delivery |
| `trays` | Integer | Positive integer, min 1 | Number of egg trays |
| `neccRate` | Number | Positive number | Base NECC tray price |
| `rateAdjustment`| Number | Number (default 0) | Adjustment in ₹ |
| `notes` | String | Optional, max 500 chars | Driver/order notes |
| `confirmDuplicate`| Boolean| Optional (default false) | Override duplicate check |

#### Successful Response (201 Created)
```json
{
  "success": true,
  "data": {
    "id": "78c9359e-648b-4a8e-a2f7-0e65c0b56ec5",
    "customerId": "d4e28409-77ba-4b2a-8991-e4071ec44a30",
    "type": "SALE",
    "date": "2026-09-08T00:00:00.000Z",
    "trays": 50,
    "neccRate": 145.50,
    "rateAdjustment": -2.00,
    "effectiveRate": 143.50,
    "saleTotal": 7175.00,
    "notes": "Delivered to shop branch 2",
    "isVoid": false,
    "createdAt": "2026-09-08T08:35:00.000Z"
  }
}
```

---

## 💻 Frontend Implementation Guide

- **Route:** `/sales/new`
- **Source Component:** [apps/web/src/pages/SaleForm.jsx](file:///d:/henaura/Henaura/apps/web/src/pages/SaleForm.jsx)
- **Features:**
  - Dynamic Customer Selector with live search and outstanding balance badge.
  - Automatic query to `/api/necc-rates/today` on page load to prefill the rate.
  - Real-time calculation card showing:
    - Base Rate
    - Adjusted Rate
    - Total Amount
    - Projected New Balance
  - Interactive Confirmation Modal for duplicate date detection.
