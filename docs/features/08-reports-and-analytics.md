# Feature 08: Reports & Business Analytics

## 📌 Overview
The **Reports & Analytics** module gives management, accountants, and distribution managers full visibility into sales volumes, collection efficiencies, payment instrument breakdowns, debtors ageing, and overdue risks. It includes real-time dashboards and an **Excel Export Engine**.

---

## 📊 Available Reports & Metrics

### 1. Sales Summary Report
- **Endpoint:** `GET /api/reports/sales-summary?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD`
- **Permissions:** `ADMIN`, `MANAGER`
- **Key Metrics:**
  - **Total Invoices / Sales Count:** Total number of non-void deliveries recorded in period.
  - **Total Trays Sold:** Aggregate trays (30 eggs/tray) moved during period.
  - **Gross Revenue (₹):** Total gross billing value debited.
- **Detailed Table:** Chronological delivery log showing Date, Customer, Trays, Effective Rate (₹), and Invoice Total (₹).

### 2. Payments & Collections Summary Report
- **Endpoint:** `GET /api/reports/payments-summary?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD`
- **Permissions:** `ADMIN`, `MANAGER`
- **Key Metrics:**
  - **Total Payments Count:** Number of receipt entries.
  - **Total Amount Collected (₹):** Total liquid cash and bank credits realized.
  - **Breakdown by Payment Mode:** Real-time distribution across instruments:
    - `CASH`
    - `UPI`
    - `CHEQUE`
    - `BANK_TRANSFER`
    - `OTHER`
- **Detailed Table:** Date, Customer, Instrument / Mode badge, Reference No, and Amount (₹).

### 3. Outstanding Balances Report
- **Endpoint:** `GET /api/reports/outstanding`
- **Permissions:** `ADMIN`, `MANAGER`
- **Key Metrics:**
  - **Total Outstanding Debt (₹):** Grand aggregate of all positive customer balances.
  - **Debtor Count:** Total count of customers carrying an active debt.
- **Ranked Customer Table:** Sorted in descending order of balance. Highlights credit limit infractions:
  - If $\text{balance} > \text{maxBalanceLimit} > 0$, the balance is rendered in high-contrast **Red**.

### 4. Overdue Receivables Report
- **Endpoint:** `GET /api/reports/overdue`
- **Permissions:** `ADMIN`, `MANAGER`
- **Criteria:** Active balance > 0 with `oldestUnpaidDate <= (Today - overdueDays)`.
- **Metrics & List:**
  - Configured overdue threshold (e.g. `> 30 days`).
  - Total overdue customer count.
  - Customer card deck listing Customer Name, Contact Phone, Pending Balance (₹), and calculated **`daysPending`**.

---

## 📥 Excel Export Engine (`ExcelJS`)

- **Endpoint:** `GET /api/reports/export/excel?customerId=<id>&startDate=<d>&endDate=<d>`
- **File Output:** `<Customer_Name>_<StartDate>_<EndDate>.xlsx`
- **MIME Type:** `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`

### Sheet Formatting Features
1. **Header Row:** Clean table definitions with optimal column widths for readability.
2. **Native Currency Formatting:** Excel cells use the official Indian Rupee format `₹#,##0.00` rather than plain raw numbers, allowing native summing and mathematical operations in Microsoft Excel and LibreOffice.
3. **Summary Aggregate Row:** Total balance computation at the bottom of the ledger.

---

## 💻 Frontend Implementation Guide

- **Route:** `/reports`
- **Source Component:** [apps/web/src/pages/Reports.jsx](file:///d:/henaura/Henaura/apps/web/src/pages/Reports.jsx)
- **UI Architecture:**
  - Tabbed interface switching between **Sales**, **Payments**, **Outstanding**, and **Overdue**.
  - Dynamic date range filter inputs for Sales and Payments tabs.
  - Skeleton loaders (`CardSkeleton`) during React Query data fetching.
  - Interactive status badges and color coding.
