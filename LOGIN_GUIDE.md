# 🥚 Muttai — Authentication & Login Guide

Welcome to the **Egg Distribution Management System (Muttai)**. This guide contains details on default credentials, environment setup, and instructions on how to log in.

---

## 🔐 Default Login Credentials

Use the following credentials to log in as the default Administrator:

*   **Email Address:** `admin@muttai.com`
*   **Password:** `Admin@1234`
*   **Access Role:** `ADMIN`

---

## 🚀 Setup & Launch Instructions

If the application is not already running or the database is not initialized, please follow these steps:

### 1. Install Dependencies
Ensure all package dependencies are installed at the workspace level:
```bash
npm install
```

### 2. Configure Environment Variables
Verify that the `DATABASE_URL` is set correctly in `apps/api/.env`:
```env
DATABASE_URL="postgresql://user:password@localhost:5432/muttai?schema=public"
```

### 3. Initialize & Seed the Database
To populate the database with the default administrator credentials and sample data, run the following:
```bash
# Navigate to the api directory
cd apps/api

# Run Prisma database migrations
npx prisma migrate dev --name init

# Generate the Prisma client
npx prisma generate

# Seed the database (creates the admin user and test data)
npm run db:seed
```

### 4. Start Development Servers
From the root folder (`HenAura`), start both the frontend and backend servers in parallel:
```bash
npm run dev
```
Once started:
*   **Frontend Web Interface:** [http://localhost:5173](http://localhost:5173)
*   **Backend API Service:** [http://localhost:3000](http://localhost:3000)

---

## 💻 Logging In

1. Open your web browser and navigate to **[http://localhost:5173](http://localhost:5173)**.
2. Enter the default administrator email (`admin@muttai.com`) and password (`Admin@1234`).
3. Click **Login** to access the main management dashboard.
