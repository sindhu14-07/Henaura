# Feature 05: Atomic Balance & FIFO Overdue Engine

## 📌 Overview
Accurate customer balances and overdue tracking are critical in agricultural commodity distribution. If balances are calculated lazily or updated with naive increments (`balance = balance + amount`), race conditions and out-of-order writes can corrupt account totals.

Henaura implements an **Atomic Balance Recomputation Engine** combined with a **First-In, First-Out (FIFO) Unpaid Invoice Allocation Algorithm** that runs inside a database transaction on every financial write.

---

## ⚖️ Atomic Recomputation Service

Located in [apps/api/src/services/balanceService.js](file:///d:/henaura/Henaura/apps/api/src/services/balanceService.js).

### Why Recomputation instead of Increments?
1. **Zero Drift:** Corruptions from network retries, race conditions, or voids are impossible because the balance is derived directly from the immutable transaction ledger.
2. **Void Resiliency:** When a transaction is voided, simply re-running `recomputeBalance` automatically recalculates the exact balance without manual reversal adjustments.
3. **Transactional Safety:** Must be called with the Prisma transaction client `tx` inside `prisma.$transaction`.

### Balance Formula

$$\text{Total Sales} = \sum_{t \in \text{Sales, not void}} t.\text{saleTotal}$$

$$\text{Total Payments} = \sum_{t \in \text{Payments, not void}} t.\text{amount}$$

$$\text{Customer Balance} = \text{round}((\text{Total Sales} - \text{Total Payments}), 2)$$

---

## 🔄 FIFO Unpaid Invoice Allocation Algorithm

How does Henaura know **which date** a debt originated from?

If a customer purchases eggs on August 1st (₹5,000) and August 10th (₹3,000), and then makes a partial payment of ₹5,000 on August 15th, the August 1st sale is fully paid off. The outstanding debt is exclusively from August 10th.

```mermaid
flowchart TD
    A[Fetch All Non-Void Transactions Ascending by Date] --> B[Calculate Total Payments & Total Sales]
    B --> C[Balance = Total Sales - Total Payments]
    C --> D{Is Balance <= 0?}
    D -- Yes --> E[Customer Not Overdue: oldestUnpaidDate = null]
    D -- No --> F[Initialize remainingPayments = Total Payments]
    F --> G[Iterate over Sales chronologically]
    G --> H{remainingPayments >= sale.amount?}
    H -- Yes --> I[remainingPayments -= sale.amount<br/>Sale is completely settled]
    H -- No --> J[sale.remaining = sale.amount - remainingPayments<br/>remainingPayments = 0]
    J --> K[First Sale with remaining > 0 is Oldest Unpaid Sale]
    K --> L[Set oldestUnpaidDate = sale.date]
    L --> M[Upsert customer_balances record]
    E --> M
```

### Algorithm Walkthrough Code
```javascript
// FIFO: apply payments to oldest sales first to find oldest unpaid date
let remainingPayments = totalPayments;
let oldestUnpaidDate = null;

for (const sale of sales) {
  if (remainingPayments >= sale.remaining) {
    remainingPayments -= sale.remaining;
    sale.remaining = 0;
  } else {
    sale.remaining -= remainingPayments;
    remainingPayments = 0;
  }

  if (sale.remaining > 0 && !oldestUnpaidDate) {
    oldestUnpaidDate = sale.date; // Earliest unpaid invoice date
  }
}

// If overall balance is zero or in advance, customer cannot be overdue
if (balance <= 0) {
  oldestUnpaidDate = null;
}
```

---

## 📅 Overdue Calculation & Ageing

A customer is flagged as **Overdue** when:

$$\text{Today} - \text{oldestUnpaidDate} > \text{System Overdue Threshold (e.g. 30 Days)}$$

### Days Pending Calculation
```javascript
const daysPending = Math.floor(
  (Date.now() - new Date(customerBalance.oldestUnpaidDate).getTime()) / (1000 * 60 * 60 * 24)
);
```

### System Configuration
The overdue threshold is stored in the `system_config` table under the key `overdueDays` (default: `30` days). Administrators can dynamically modify this threshold in **System Settings** without redeploying the backend.

---

## 🛡️ Edge Cases Handled

| Edge Case | System Behavior |
|---|---|
| **Zero Transactions** | Balance is `0.00`, `lastSaleDate = null`, `lastPaymentDate = null`, `oldestUnpaidDate = null`. |
| **Advance Payment** | `balance < 0.00`. `oldestUnpaidDate` is explicitly set to `null`. Customer never flagged as overdue. |
| **Exact Settlement** | `balance == 0.00`. `oldestUnpaidDate = null`. |
| **Transaction Voided** | Balance recalculates without the voided record; FIFO shifts to reflect the adjusted transaction history. |
| **Multiple Sales Same Day**| Chronologically sorted by internal timestamp and ID. |
