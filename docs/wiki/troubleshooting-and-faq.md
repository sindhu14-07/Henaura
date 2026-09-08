# Wiki: Troubleshooting Runbook & Operational FAQ

## 📌 Common Operational Scenarios & Troubleshooting

This runbook covers common runtime scenarios, error codes, and operational recovery procedures.

---

## 🔍 Issue 1: Customer Reports Not Receiving WhatsApp / SMS

### Symptoms
- Payment recorded or overdue alert sent, but the customer did not receive any message on their mobile.

### Investigation Steps
1. **Check DND Window:**
   - Did the trigger occur between **21:00 and 07:00 IST**?
   - If yes, notifications are intentionally skipped. Query `notifications` table:
     ```sql
     SELECT * FROM notifications WHERE "customerId" = '<id>' AND status = 'SKIPPED';
     ```
2. **Check Daily De-duplication:**
   - Has a notification of this type already been sent to this customer today? The system allows at most 1 alert per customer per type per day.
3. **Verify Dev vs Production Mode:**
   - In local development without Meta/Twilio tokens, messages are printed to the API stdout console as `[WhatsApp MOCK]` and not delivered over cellular networks.
4. **Verify Mobile Number Format:**
   - Numbers must be standard 10-digit Indian numbers or formatted with E.164 (e.g. `+919876543210`).

---

## 🔍 Issue 2: Customer Balance Looks Incorrect or Out of Sync

### Symptoms
- Staff member claims the displayed customer balance does not match their expectations.

### Root Cause
- Customer balances are derived directly from non-voided transactions. Any discrepancy is typically caused by:
  1. A transaction entered with an incorrect date.
  2. A transaction marked as void.
  3. An unrecorded payment.

### Resolution Runbook
1. Open the customer's **Ledger View** at `/customers/:id`.
2. Inspect the running balance line by line.
3. If an erroneous transaction exists, have an **Admin or Manager** void it with an explicit reason.
4. The system will immediately and atomically execute `recomputeBalance()`, updating `customer_balances` in real time.

---

## 🔍 Issue 3: 401 Unauthorized / Token Expired / Sudden Logout

### Symptoms
- User is suddenly logged out or receives `401 Unauthorized: Refresh token already used. All sessions revoked.`

### Root Cause
- **Refresh Token Reuse Detection:** Henaura uses strict single-use refresh token rotation.
- If two simultaneous requests attempt to exchange the same refresh token (e.g. two browser tabs waking up simultaneously), the second request is flagged as a token replay.
- To prevent credential theft, the system terminates all sessions for that user.

### Resolution
- Log in again with your email and password at `/login`.
- If on unstable network connections, ensure browser tabs are refreshed individually.

---

## 🔍 Issue 4: "Cannot delete customer with existing transactions"

### Symptoms
- Administrator attempts to delete a customer via `DELETE /api/customers/:id` and receives HTTP 409 Conflict.

### Rationale & Policy
- In financial accounting, **hard-deleting a customer who has transaction rows would orphan ledger history** and break double-entry balance audits.
- **Resolution:** Navigate to the customer's edit screen and uncheck the **Active** checkbox (`isActive: false`). The customer will no longer appear in daily delivery routes or active customer lists, but historical ledgers will remain intact.

---

## ❓ Frequently Asked Questions (FAQ)

### Q1: What is 1 tray of eggs?
**A:** In wholesale poultry commerce in Tamil Nadu, 1 tray equals exactly **30 eggs**. Deliveries and pricing are quoted per tray.

### Q2: Can a worker edit a past transaction?
**A:** No. Financial transactions are immutable. Workers cannot edit or void past sales or payments. Only Admins and Managers can void a transaction, after which a new corrected entry can be created.

### Q3: How do advance payments work?
**A:** If a customer pays more than their outstanding balance, their balance becomes negative (e.g. `-₹2,500.00`). In the UI, this is displayed with a green **Advance** badge. Subsequent sales will consume this advance credit until the balance returns to positive.

### Q4: Where are database backups stored?
**A:** Backups should be configured on the host server or cloud database service using `pg_dump` or managed automated snapshots. See [Deployment & DevOps](file:///d:/henaura/Henaura/docs/wiki/deployment-and-devops.md) for sample automation scripts.
