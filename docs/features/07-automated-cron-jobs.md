# Feature 07: Automated Background Cron Jobs

## 📌 Overview
Henaura runs automated scheduled background jobs powered by `node-cron` inside the Express backend process ([apps/api/src/jobs/index.js](file:///d:/henaura/Henaura/apps/api/src/jobs/index.js)). 

These background jobs proactively monitor customer balances, detect ageing receivables, notify field operators of overdue debts, and send weekly payment reminders.

---

## ⏰ Cron Schedule Matrix

| Job Name | Schedule Expression | Frequency | Local Execution Time | UTC Equivalent |
|---|---|---|---|---|
| **Daily Overdue Check** | `30 1 * * *` | Every Day | **07:00 IST** (Morning) | 01:30 UTC |
| **Weekly Payment Reminder** | `30 2 * * 1` | Every Monday | **08:00 IST** (Monday morning) | 02:30 UTC |

Both jobs run during business hours (outside the 21:00-07:00 IST DND window), ensuring that notifications are processed immediately.

---

## 🔍 Job 1: Daily Overdue Check (`30 1 * * *`)

### Objective
Identify all customers who hold unpaid egg invoices that have exceeded the system overdue threshold (e.g. 30 days) and trigger collection alerts.

### Workflow & Logic
1. Reads dynamic threshold `overdueDays` from `SystemConfig` table (defaults to `30` if not set).
2. Computes the UTC cutoff date:
   $$\text{Cutoff Date} = \text{Current Date} - \text{overdueDays}$$
3. Queries `CustomerBalance` where:
   - `balance > 0`
   - `oldestUnpaidDate <= Cutoff Date`
4. For each overdue customer:
   - Calculates exact `daysPending`:
     $$\text{daysPending} = \left\lfloor \frac{\text{now} - \text{oldestUnpaidDate}}{86,400,000} \right\rfloor$$
   - Emits an **Admin Log Alert**:
     ```
     [CRON] OVERDUE: Sri Krishna Sweets has ₹18,400.00 pending since 2026-08-01 (38 days). Phone: +919876543210
     ```
   - Invokes `sendNotification()` to dispatch an `OVERDUE` alert to the customer's phone.
5. Logs job completion summary:
   ```
   [CRON] Overdue check complete. 4 customers notified.
   ```

---

## 📅 Job 2: Weekly Payment Reminder (`30 2 * * 1`)

### Objective
Provide a gentle start-of-the-week payment reminder to regular customers with an outstanding debt who have not made any payments in the last 7 days.

### Workflow & Logic
1. Calculates cutoff date for recent activity:
   $$\text{Seven Days Ago} = \text{Current Date} - 7 \text{ days}$$
2. Queries all `CustomerBalance` records where `balance > 0`.
3. Filters customers:
   - **Skip condition:** If `customerBalance.lastPaymentDate >= Seven Days Ago`, the customer is skipped (they made a payment recently; do not badger them).
4. For customers who haven't paid in the past 7 days:
   - Invokes `sendNotification()` with type `WEEKLY_REMINDER`.
   - Notification de-duplication guarantees only 1 message per day.

---

## 🛡️ Error Handling & Operational Monitoring

- Both cron job handlers are wrapped in comprehensive `try/catch` blocks.
- If an individual customer's notification fails, errors are caught and logged without aborting the loop for remaining customers.
- Cron start status is emitted on API initialization:
  ```
  📅 Cron jobs started (overdue: daily 07:00 IST, reminder: Monday 08:00 IST)
  ```
