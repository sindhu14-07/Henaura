# 🥚 Henaura — End-User & Operations Guide

Welcome to the **Henaura (Muttai)** User Guide. This comprehensive guide walks business owners, office managers, billing clerks, and field delivery operators through onboarding onto the platform and executing daily distribution workflows.

---

## 📑 Table of Contents

1. [Introduction & Core Concepts](#1-introduction--core-concepts)
2. [User Roles & Permissions](#2-user-roles--permissions)
3. [First-Time Onboarding & Login](#3-first-time-onboarding--login)
4. [Initial System Setup](#4-initial-system-setup)
5. [Daily Operational Workflows](#5-daily-operational-workflows)
   - [Step 1: Check / Update Daily NECC Rates](#step-1-check--update-daily-necc-rates)
   - [Step 2: Review Morning Dashboard & Overdues](#step-2-review-morning-dashboard--overdues)
   - [Step 3: Record Egg Deliveries (Sales)](#step-3-record-egg-deliveries-sales)
   - [Step 4: Record Payments & Collections](#step-4-record-payments--collections)
   - [Step 5: Inspect Customer Ledgers & Statements](#step-5-inspect-customer-ledgers--statements)
6. [End-of-Day Closing & Reporting](#6-end-of-day-closing--reporting)
7. [Automated Reminders & Notifications](#7-automated-reminders--notifications)
8. [Frequently Asked Questions (FAQ) & Common Issues](#8-frequently-asked-questions-faq--common-issues)

---

## 1. Introduction & Core Concepts

Henaura is a specialized management system designed specifically for wholesale egg distribution operations. 

### Key Concepts & Terminology

- **Tray:** The primary unit of wholesale egg sales. **1 Tray = 30 Eggs**.
- **NECC Rate:** The official daily benchmark egg price declared by the **National Egg Coordination Committee (NECC)** (e.g., Coimbatore zone).
- **Rate Adjustment (+/- ₹):** A per-tray margin or discount applied to a specific customer based on volume, transport cost, or contract agreements.
  $$\text{Effective Rate per Tray} = \text{NECC Tray Rate} + \text{Rate Adjustment}$$
  $$\text{Total Invoice Amount} = \text{Trays Sold} \times \text{Effective Rate per Tray}$$
- **Rolling Credit Balance:** The live amount a customer currently owes your business. When a sale is recorded, their balance increases (debit); when a payment is logged, their balance decreases (credit).
- **FIFO (First-In, First-Out) Overdue Tracking:** The system allocates payments to the oldest outstanding invoices first. Overdue days represent the age of the oldest unpaid invoice rather than a generic calendar delay.
- **Credit Limit (`maxBalanceLimit`):** The maximum outstanding balance allowed for a customer before warning alerts are raised.

---

## 2. User Roles & Permissions

Henaura utilizes Role-Based Access Control (RBAC) to ensure staff members have access to the appropriate tools:

| Feature / Page | Administrator (`ADMIN`) | Manager (`MANAGER`) | Operator / Field Staff (`OPERATOR`) |
|---|:---:|:---:|:---:|
| **Dashboard** | Full access | Full access | Full access |
| **Record New Sale** | ✅ | ✅ | ✅ |
| **Record Payment** | ✅ | ✅ | ✅ |
| **Customer Directory & Ledgers** | ✅ | ✅ | ✅ (View & Add) |
| **NECC Daily Rates** | ✅ | ✅ | ❌ |
| **Reports & Excel Exports** | ✅ | ✅ | ❌ |
| **User Administration** | ✅ | ❌ | ❌ |
| **System Settings** | ✅ | ❌ | ❌ |
| **Voiding Transactions** | ✅ | ❌ | ❌ |

---

## 3. First-Time Onboarding & Login

### Step 1: Access the Application
Open Google Chrome, Safari, or Microsoft Edge on your computer, tablet, or smartphone and navigate to the web address:
- **Local Development:** `http://localhost:5173`
- **Production Server:** `https://your-domain.com` (as provided by your IT administrator)

### Step 2: Enter Default Credentials
On the login screen, enter your credentials:
- **Email:** `admin@muttai.com`
- **Password:** `Admin@1234`
- Click **Sign In**.

> [!IMPORTANT]
> Immediately after your initial login, navigate to **User Management** or update your password to secure the administrator account.

---

## 4. Initial System Setup

Before recording daily sales, an Administrator or Manager should complete these setup tasks:

### 4.1. Configure Company Profile & Default Policies
1. In the sidebar, click **Settings** (`/settings`).
2. Review and adjust:
   - **Company Information:** Business name, contact phone number, address (these appear on generated invoices & statements).
   - **Default Overdue Days Threshold:** Standard grace period (e.g., `30` days) before an unpaid balance is flagged as overdue.
   - **Default Credit Limit:** Default maximum balance for newly created customers (set to `0` for unlimited).
3. Click **Save Settings**.

### 4.2. Onboard Your Customers
1. In the sidebar, click **Customers** (`/customers`).
2. Click **+ Add Customer**.
3. Fill in the customer profile:
   - **Store / Business Name:** e.g., *Lakshmi Bakery*, *Anbu Supermarket*.
   - **Primary Phone:** Mobile number in international format (e.g., `+919876543201`) — required for automated WhatsApp/SMS receipts.
   - **Route / Location:** Delivery cluster or street (e.g., *RS Puram*, *Gandhipuram*).
   - **Credit Limit (₹):** Maximum allowed outstanding credit (e.g., `50000`).
4. Click **Create Customer**. Repeat for all initial customers.

### 4.3. Create Staff Accounts
1. In the sidebar, click **Users** (`/users`).
2. Click **+ Add User**.
3. Enter their full name, email address, initial password, and assign their role (`OPERATOR` for delivery workers, `MANAGER` for shop supervisors).
4. Share the credentials securely with the staff member.

---

## 5. Daily Operational Workflows

Below is the standard day-to-day workflow for managing distribution.

### Step 1: Check / Update Daily NECC Rates
*(Completed by Manager or Admin every morning)*

1. Navigate to **NECC Rates** (`/necc-rates`).
2. Confirm if today's rate has been published.
3. If not, click **+ Add Today's Rate**:
   - **Date:** Today's date (defaults to current date).
   - **Rate per Egg (₹):** e.g., `5.20`.
   - The system automatically computes the standard **Tray Rate (30 eggs)**: `₹ 156.00`.
4. Click **Save Rate**. All subsequent sales recorded for this date will automatically pre-populate this benchmark price.

---

### Step 2: Review Morning Dashboard & Overdues
*(Completed by Manager & Operators before dispatch)*

1. Navigate to **Dashboard** (`/`).
2. Review the key summary metric cards:
   - **Today's Sales Total (₹ & Trays)**.
   - **Today's Collections (₹)**.
   - **Total Outstanding Balance across all customers**.
   - **Total Overdue Amount (> 30 Days)**.
3. Check the **Overdue Customers Alert Widget** to identify stores that must clear outstanding dues before fresh crates of eggs are delivered.

---

### Step 3: Record Egg Deliveries (Sales)
*(Completed by Field Operators or Billing Staff upon delivery)*

1. Click **New Sale** (`/sales/new`) from the sidebar or dashboard.
2. Fill in the sale details:
   - **Customer:** Select the customer from the searchable dropdown. The screen immediately displays their current balance and remaining credit limit.
   - **Date:** Delivery date (defaults to today).
   - **Trays Delivered:** Number of trays (e.g., `25`).
   - **Base Tray Rate (₹):** Auto-filled from the day's NECC rate.
   - **Rate Adjustment (₹ per tray):** Enter any negotiated premium or discount (e.g., `-2.00` for discount, `+1.00` for delivery surcharge).
   - **Notes / Vehicle / Invoice No:** Optional delivery remarks.
3. Review the **Calculated Total Amount**.
4. Click **Submit Sale**.

> [!TIP]
> **Duplicate Sale Prevention:** If a sale was already recorded for this customer on the same date, Henaura will show a confirmation prompt to prevent accidental double-billing. Click **Confirm** only if it is genuinely a second delivery on the same day.

> [!WARNING]
> **Credit Limit Warning:** If the sale causes the customer's balance to exceed their configured credit limit, a warning banner will appear and an automated balance exceeded alert will be triggered.

---

### Step 4: Record Payments & Collections
*(Completed whenever cash, UPI, or cheque payment is collected)*

1. Click **New Payment** (`/payments/new`).
2. Enter the collection details:
   - **Customer:** Choose the customer. Their current outstanding balance will be displayed.
   - **Amount Paid (₹):** Enter the received amount (e.g., `10000`).
   - **Payment Date:** Date payment was received.
   - **Payment Mode:** Select **Cash**, **UPI**, **Bank Transfer**, or **Cheque**.
   - **Reference / UTR Number:** For UPI or Bank transfers, enter the transaction ID / UTR; for cheques, enter the cheque number.
   - **Notes:** Optional notes (e.g., "Received by Driver Ramesh").
3. Click **Submit Payment**.

Upon submission:
- The customer's ledger balance is immediately credited.
- Outstanding FIFO invoices are automatically marked as cleared or partially paid.
- An instant confirmation receipt message (WhatsApp / SMS) is scheduled for the customer's phone number.

---

### Step 5: Inspect Customer Ledgers & Statements
*(Completed whenever a customer inquires about their balance or before payment follow-up)*

1. Navigate to **Customers** (`/customers`).
2. Search for the customer by name, phone number, or filter by overdue status.
3. Click on the customer name to open their **Customer Profile** (`/customers/:id`).
4. On this page you can:
   - View **Current Balance**, **Credit Limit**, and **Oldest Unpaid Invoice Age (Overdue Days)**.
   - Inspect the **Transaction Ledger** (chronological history of all sales, payments, and running balance).
   - Click **Download Statement (PDF / Excel)** to export an official ledger statement for the customer.
   - Click **Send Reminder Now** to dispatch an instant payment reminder message via WhatsApp / SMS.

---

## 6. End-of-Day Closing & Reporting

At the end of each business day, Managers and Admins perform day-end reconciliation:

1. Navigate to **Reports** (`/reports`).
2. Select your reporting view:
   - **Sales Summary:** View total trays distributed, gross revenue, and customer-wise breakdown for today or any custom date range.
   - **Collection Report:** Reconcile cash, UPI, and bank collections collected by delivery staff against physical cash and bank statements.
   - **Overdue Aging Report:** View customers grouped by aging buckets (`Current`, `1-15 Days`, `16-30 Days`, `31-60 Days`, `60+ Days`).
3. Click **Export to Excel (.xlsx)** to download clean, formatted spreadsheets for your accountant or tax filing.

---

## 7. Automated Reminders & Notifications

Henaura includes built-in background services that handle messaging automatically:

1. **Instant Transaction Alerts:**
   - When a sale or payment is recorded, an instant digital receipt is sent to the customer's mobile number via WhatsApp or SMS.
2. **Scheduled Overdue Reminders:**
   - A daily automated job checks for invoices exceeding the overdue threshold (e.g., 30 days) and dispatches polite reminder messages with outstanding balance details.
3. **Do-Not-Disturb (DND) Compliance:**
   - Automated reminder messages are only sent between **9:00 AM and 8:00 PM IST**. Any reminder triggered outside business hours is queued and dispatched the following morning.

---

## 8. Frequently Asked Questions (FAQ) & Common Issues

### Q1: What should I do if a delivery operator entered the wrong quantity or customer?
- Only an **Administrator** can void mistaken transactions.
- Go to the **Customer Profile** (`/customers/:id`), locate the specific transaction in the ledger, and click **Void Transaction**.
- Enter the reason for voiding. The system will atomically reverse the customer's balance and recompute the FIFO invoice statuses.

### Q2: A customer made an advance payment before taking delivery. How do I record it?
- Record a payment through **New Payment** as usual.
- The payment will reduce their balance. If they owed zero, their balance will become negative (e.g., `-₹ 5,000`), representing an advance credit.
- When their next sale is recorded, the advance credit will automatically apply toward the new invoice.

### Q3: What does the "Duplicate Sale Warning" mean?
- It means a delivery was already logged for that specific customer on the selected calendar date.
- Check the customer's ledger first to ensure the operator isn't submitting the same bill twice. If they made two distinct morning and evening deliveries, click **Confirm** to proceed.

### Q4: How do I change a customer's credit limit?
- Navigate to **Customers** (`/customers`) -> Select Customer -> Click **Edit Customer**.
- Update the **Credit Limit (₹)** field and click **Save Changes**. Setting it to `0` removes the limit.

### Q5: Why didn't a customer receive their WhatsApp / SMS receipt?
1. Check that the customer's phone number includes the country code (e.g., `+919876543210`).
2. Verify if the transaction was entered during DND hours (8:00 PM to 9:00 AM). If so, the reminder is queued for morning delivery.
3. Ensure WhatsApp / Twilio credentials are fully configured in the server environment settings.
