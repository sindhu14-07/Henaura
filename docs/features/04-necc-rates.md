# Feature 04: NECC Egg Rates Management

## 📌 Overview
In India, the **National Egg Coordination Committee (NECC)** sets the daily wholesale benchmark price for table eggs across production and consumption zones (Namakkal, Chennai, Bangalore, Coimbatore, etc.). 

The **NECC Rates** feature enables administrators and managers to configure and manage official daily rates, providing seamless rate pre-filling in daily sales workflows and maintaining historical price logs.

---

## 🏛️ Domain Concepts

- **Wholesale Price Unit:** Although NECC prices are often cited per egg (e.g. `₹4.85` per piece) in press reports, commercial distribution wholesale in Coimbatore trades strictly per **tray** (1 tray = 30 eggs, e.g. $30 \times 4.85 = ₹145.50$ per tray).
- **Date Key:** The database enforces a strict `@unique` constraint on the `date` field (`db.Date`) in the `necc_rates` table. There can only be one benchmark rate per calendar date.
- **Source Tracking:** Rates can be entered manually (`source: "manual"`) or via automated scraping/API sync (`source: "api"` / `"necc_feed"`).

---

## ⚙️ Business Rules

1. **Upsert Logic:**
   - Entering a rate for a date that already exists updates the existing rate record rather than creating a duplicate.
   - Every creation or update logs an entry in `AuditLog` capturing user ID, old rate, and new rate.
2. **Auto-Prefill on Sales Entry:**
   - When a field worker opens the **New Sale** screen, the frontend automatically queries `/api/necc-rates/today`.
   - If a rate is found for the current date, it is automatically pre-filled into the `neccRate` field.
   - If no rate has been registered yet, the input allows manual entry and displays an informational prompt to set today's rate.
3. **Role Authorization:**
   - Creating or updating NECC rates requires `ADMIN` or `MANAGER` role.
   - Field workers (`WORKER`) have read-only access to view rates.

---

## 🛠️ API Specification

### 1. Get Today's NECC Rate
- **Method:** `GET`
- **Path:** `/api/necc-rates/today`
- **Auth:** All authenticated users (`ADMIN`, `MANAGER`, `WORKER`)
- **Response (Rate Set):**
  ```json
  {
    "success": true,
    "data": {
      "id": "e305e977-c93d-4c3d-b4ef-bc1e7ca6114d",
      "date": "2026-09-08T00:00:00.000Z",
      "rate": 146.00,
      "source": "manual",
      "createdAt": "2026-09-08T06:00:00.000Z"
    }
  }
  ```
- **Response (Rate Not Set Yet):**
  ```json
  {
    "success": true,
    "data": null,
    "meta": {
      "warning": "No NECC rate set for today"
    }
  }
  ```

### 2. List Historical Rates
- **Method:** `GET`
- **Path:** `/api/necc-rates?startDate=2026-08-01&endDate=2026-09-08&limit=30`
- Returns array of rates ordered by `date desc`.

### 3. Record / Update Rate (Upsert)
- **Method:** `POST`
- **Path:** `/api/necc-rates`
- **Auth:** `ADMIN`, `MANAGER`
- **Payload:**
  ```json
  {
    "date": "2026-09-08",
    "rate": 146.50,
    "source": "manual"
  }
  ```
- **Response:** `201 Created`

---

## 💻 Frontend Implementation Guide

- **Route:** `/necc-rates`
- **Source Component:** [apps/web/src/pages/NeccRates.jsx](file:///d:/henaura/Henaura/apps/web/src/pages/NeccRates.jsx)
- **Features:**
  - Date picker defaulting to current date.
  - Number input for tray rate (₹).
  - Historical rates table displaying date, rate, source tag, and creation timestamp.
  - Direct link from the Dashboard banner when today's rate has not yet been submitted.
