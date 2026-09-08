# Feature 02: Payment Collection & Recording

## 📌 Overview
The **Payment Collection** module allows workers, drivers, and cashiers to record financial settlements collected from customers. The module supports diverse payment instruments common in regional Indian business trade, manages advance receipts, triggers automated customer digital receipts via WhatsApp/SMS, and automatically credits customer running balances.

---

## 💳 Supported Payment Modes

| Payment Mode | Prisma Enum Value | Typical Usage / Evidence Required |
|---|---|---|
| **Cash** | `CASH` | Direct cash collection by field workers or counter payment. |
| **UPI** | `UPI` | Google Pay, PhonePe, Paytm, or BHIM. Transaction UTR / Ref No recommended. |
| **Cheque** | `CHEQUE` | Post-dated or current bank cheques. Cheque number & issuing bank in reference field. |
| **Bank Transfer**| `BANK_TRANSFER` | NEFT, RTGS, or IMPS settlement directly to company current account. |
| **Other** | `OTHER` | Adjustment credit notes, discounts, or settlement vouchers. |

---

## ⚙️ Business Rules & Edge Cases

### 1. Advance Payment Warning
- If a customer owes ₹5,000, but pays ₹7,000, the remaining ₹2,000 represents an **Advance Balance** (account balance becomes negative: `-₹2,000.00`).
- To prevent accidental keystrokes (e.g. adding an extra zero), the system evaluates:
  $$\text{Amount} > \text{Current Outstanding Balance}$$
- If `confirmAdvance` is not supplied as `true`, the API rejects with HTTP 400 `{ advanceWarning: true }`.
- The frontend triggers a confirmation dialog:
  > *"This payment (₹7,000) exceeds the customer's current balance (₹5,000). Do you want to record an advance of ₹2,000?"*
- Once approved by the user, the submission completes with `confirmAdvance: true`.

### 2. Atomic Balance Credit
Every payment execution runs inside an isolated PostgreSQL transaction `prisma.$transaction`.
Upon recording the payment:
1. Transaction row is inserted.
2. `recomputeBalance(tx, customerId)` aggregates non-voided sales minus non-voided payments.
3. FIFO payment application is re-evaluated to adjust `oldestUnpaidDate`.

### 3. Automated Digital Receipt
Immediately following successful transaction commit:
- The system drafts a receipt notification:
  > *"Dear [Customer Name], we have received your payment of ₹[Amount] via [Mode] on [Date]. Thank you! - [Business Name]"*
- Sends the receipt via the notification pipeline (WhatsApp primary, SMS fallback).

---

## 🔄 Sequence Diagram

```mermaid
sequenceDiagram
    autonumber
    actor Worker as Field Worker
    participant UI as Web Frontend (PaymentForm)
    participant API as Express API (/transactions/payment)
    participant DB as PostgreSQL
    participant Notif as Notification Service

    Worker->>UI: Select Customer, Enter Amount & Mode (e.g. UPI)
    UI->>UI: Check Amount against current balance
    opt Amount > Balance and not confirmed
        UI-->>Worker: Show Advance Payment Dialog
    end
    Worker->>UI: Confirm & Submit
    UI->>API: POST /api/transactions/payment
    API->>DB: Begin prisma.$transaction
    API->>DB: Insert Transaction (PAYMENT)
    API->>DB: recomputeBalance(tx, customerId)
    API->>DB: Commit prisma.$transaction
    API->>DB: Record Audit Log (CREATE PAYMENT)
    API->>Notif: Send PAYMENT_RECEIVED notification (WhatsApp/SMS)
    API-->>UI: 201 Created
    UI-->>Worker: Show Success Banner & Reset Form
```

---

## 🛠️ API Specification

### Endpoint: Record Payment
- **Method:** `POST`
- **Path:** `/api/transactions/payment`
- **Auth:** Required (`ADMIN`, `MANAGER`, `WORKER`)

#### Request Body
```json
{
  "customerId": "d4e28409-77ba-4b2a-8991-e4071ec44a30",
  "date": "2026-09-08",
  "amount": 5000.00,
  "paymentMode": "UPI",
  "referenceNo": "UPI/428910284912",
  "notes": "Paid by GooglePay",
  "idempotencyKey": "f3b064c2-9e84-482a-a9e9-d7b82fa7c841",
  "confirmAdvance": false
}
```

#### Response (201 Created)
```json
{
  "success": true,
  "data": {
    "id": "e6a0d2f8-bf71-49fa-a342-9f33b1e3e839",
    "customerId": "d4e28409-77ba-4b2a-8991-e4071ec44a30",
    "type": "PAYMENT",
    "date": "2026-09-08T00:00:00.000Z",
    "amount": 5000.00,
    "paymentMode": "UPI",
    "referenceNo": "UPI/428910284912",
    "notes": "Paid by GooglePay",
    "isVoid": false,
    "createdAt": "2026-09-08T09:12:00.000Z"
  }
}
```

---

## 💻 Frontend Implementation Guide

- **Route:** `/payments/new`
- **Source Component:** [apps/web/src/pages/PaymentForm.jsx](file:///d:/henaura/Henaura/apps/web/src/pages/PaymentForm.jsx)
- **Features:**
  - Auto-fills customer when navigated via `?customer=<id>` from customer detail.
  - Interactive Mode Selector buttons (Cash, UPI, Cheque, Bank Transfer).
  - Quick Amount Buttons (`Full Balance`, `₹1,000`, `₹5,000`, `₹10,000`).
  - Advance payment modal trigger.
