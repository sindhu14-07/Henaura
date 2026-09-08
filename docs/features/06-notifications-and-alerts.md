# Feature 06: Notifications & Alerts Pipeline

## 📌 Overview
The **Notifications & Alerts Pipeline** keeps customers informed about account activity (receipts, credit alerts, weekly reminders) and gives management immediate visibility into overdue debts or customer credit limit violations.

The system features a dual-channel architecture using **WhatsApp (Meta Cloud API)** as the primary messaging channel and **SMS (Twilio)** as a reliable fallback, governed by **Do Not Disturb (DND)** business hours and **Daily De-duplication** safeguards.

---

## 🏗️ Pipeline Architecture

```mermaid
flowchart TD
    Trigger[Trigger Event: Payment, Limit Exceeded, Cron Job] --> DND{Within DND Window?<br/>21:00 - 07:00 IST}
    DND -- Yes --> Skip[Skip Delivery & Log Notification<br/>Status: SKIPPED / Reason: DND window]
    DND -- No --> Dedup{Already Sent Today?<br/>Same Customer + Type}
    Dedup -- Yes --> Ignore[Ignore / Suppress Duplicate]
    Dedup -- No --> WhatsApp[Attempt Delivery via WhatsApp Meta API]
    WhatsApp -- Success --> LogWA[Log Notification<br/>Channel: WHATSAPP, Status: SENT]
    WhatsApp -- Failed --> RetryWA[Wait 5 Min & Retry WhatsApp]
    RetryWA -- Success --> LogRetry[Log Notification<br/>Channel: WHATSAPP, Status: SENT, Retries: 1]
    RetryWA -- Failed --> SMS[Fallback to SMS via Twilio API]
    SMS -- Success --> LogSMS[Log Notification<br/>Channel: SMS, Status: SENT]
    SMS -- Failed --> LogFail[Log Notification<br/>Channel: SMS, Status: FAILED]
```

---

## ⏰ Do Not Disturb (DND) Window

To respect regional telecom guidelines and customer privacy:
- **DND Hours:** **21:00 to 07:00 IST (9:00 PM to 7:00 AM)**.
- Any notification triggered during this interval is skipped with `status: "SKIPPED"` and `failReason: "DND window"`.
- Prevents late-night messages from disturbing restaurant and retail store owners.

Implementation in [apps/api/src/utils/helpers.js](file:///d:/henaura/Henaura/apps/api/src/utils/helpers.js#L74-L80):
```javascript
export function isDNDWindow() {
  const now = new Date();
  const istOffset = 5.5 * 60 * 60 * 1000;
  const istTime = new Date(now.getTime() + istOffset);
  const hour = istTime.getUTCHours();
  return hour >= 21 || hour < 7;
}
```

---

## 🚫 Anti-Spam / Daily De-duplication

To prevent flooding customers with multiple identical reminders on the same day:
- The system queries `notifications` table for records matching:
  - Same `customerId`
  - Same `type` (e.g. `OVERDUE` or `BALANCE_EXCEEDED`)
  - `status` in `['SENT', 'QUEUED']`
  - `createdAt >= today 00:00:00 IST`
- If an alert of that type was already delivered today, subsequent triggers are suppressed silently.

---

## 🔔 Notification Types & Message Templates

| Type | Trigger | Channels | Template Example |
|---|---|---|---|
| `PAYMENT_RECEIVED` | Successful payment recording | WhatsApp / SMS | *"Dear [Name], we have received your payment of ₹[Amount] via [Mode] on [Date]. Thank you! - [Business Name]"* |
| `BALANCE_EXCEEDED` | New sale pushes balance > `maxBalanceLimit` | WhatsApp / SMS + Admin Alert | *"Dear [Name], your outstanding balance with [Business Name] is ₹[Bal], which exceeds your credit limit of ₹[Limit]. Please make a payment soon. Contact: [Phone]"* |
| `OVERDUE` | Daily cron detects unpaid invoice older than threshold | WhatsApp / SMS + Admin Alert | *"Dear [Name], your outstanding balance of ₹[Bal] with [Business Name] is overdue by [Days] days. Kindly arrange payment at your earliest convenience."* |
| `WEEKLY_REMINDER` | Monday cron for accounts with balance > 0 and no payment in 7d | WhatsApp / SMS | *"Dear [Name], you have an outstanding balance of ₹[Bal] with [Business Name]. Kindly arrange payment at your earliest convenience."* |

---

## 🗄️ Database Tracking Model (`notifications`)

Every notification attempt is logged in PostgreSQL for transparency and compliance:

```prisma
model Notification {
  id          String              @id @default(uuid())
  customerId  String
  type        NotificationType    // BALANCE_EXCEEDED, OVERDUE, WEEKLY_REMINDER, PAYMENT_RECEIVED
  channel     NotificationChannel // WHATSAPP, SMS
  status      NotificationStatus  // QUEUED, SENT, FAILED, SKIPPED
  message     String
  recipient   String
  retryCount  Int                 @default(0)
  sentAt      DateTime?
  failReason  String?
  createdAt   DateTime            @default(now())

  customer    Customer            @relation(fields: [customerId], references: [id])
}
```

---

## 🧪 Development Mocking

When API credentials are not supplied in `.env` (default local development state):
- WhatsApp and SMS services gracefully detect empty secrets and print mock deliveries directly to the server terminal:
  ```
  [WhatsApp MOCK] To: +919876543210 | Dear Kavitha Bakery, we have received your payment...
  [SMS MOCK] To: +919876543210 | Dear Kavitha Bakery, ...
  ```
- This allows developers to test all financial workflows without incurring API costs or sending real SMS messages.
