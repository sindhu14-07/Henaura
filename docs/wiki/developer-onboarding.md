# Wiki: Developer Onboarding & Local Setup

## 📌 Welcome to Henaura Engineering
This onboarding guide walks you through setting up your local environment, installing dependencies, configuring PostgreSQL, applying database migrations, seeding default test accounts, and running the development environment.

---

## 💻 Prerequisites

Ensure you have the following installed on your machine:
- **Node.js:** v20.x or later (LTS recommended).
- **npm:** v9.x or later.
- **PostgreSQL:** v16.x (running locally or via Docker).
- **Git:** v2.30+.

---

## 🚀 Step-by-Step Setup

### 1. Clone the Repository
```bash
git clone <repository-url>
cd Henaura
```

### 2. Install Dependencies
Install all workspace dependencies from the root directory:
```bash
npm install
```

### 3. Configure Environment Variables
Copy the template `.env.example` file to `apps/api/.env`:

```bash
# On Linux/macOS
cp .env.example apps/api/.env

# On Windows PowerShell
Copy-Item .env.example apps/api/.env
```

Open `apps/api/.env` and verify your PostgreSQL connection URL:
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/muttai?schema=public"
JWT_ACCESS_SECRET="local-dev-jwt-access-secret-32-chars-long"
JWT_REFRESH_SECRET="local-dev-jwt-refresh-secret-32-chars-long"
```

### 4. Database Setup & Prisma Migrations
Navigate into the API application directory, run migrations, and seed initial users:

```bash
cd apps/api

# Run Prisma migrations
npx prisma migrate dev --name init

# Generate Prisma Client types
npx prisma generate

# Seed initial admin user and system config
npm run db:seed
```

### 5. Start Development Servers
Return to the project root directory and run:

```bash
npm run dev
```

This starts both development servers concurrently:
- **Backend API:** `http://localhost:3000`
- **Frontend SPA:** `http://localhost:5173`

---

## 🔑 Default Credentials

The database seed initializes an administrative account:
- **URL:** `http://localhost:5173/login`
- **Email:** `admin@muttai.com`
- **Password:** `Admin@1234`
- **Role:** `ADMIN`

---

## 📂 Codebase Navigation Cheatsheet

| Path | Purpose |
|---|---|
| `apps/api/src/index.js` | Express server entrypoint, middleware registration, route mounting |
| `apps/api/src/routes/` | REST controllers for auth, customers, transactions, reports |
| `apps/api/src/services/` | Core business logic: `balanceService`, `notificationService` |
| `apps/api/src/jobs/` | Node-cron scheduled workers |
| `apps/api/prisma/schema.prisma` | PostgreSQL schema and relation definitions |
| `apps/web/src/App.jsx` | React Router page map and role guards |
| `apps/web/src/pages/` | Screen views (Dashboard, Customers, Sales, Payments, Reports) |
| `apps/web/src/services/api.js` | Axios client with JWT refresh interceptor |

---

## 🛠️ Useful NPM Scripts

Run these from the repository root:

```bash
# Start both API and Web concurrently in dev mode
npm run dev

# Start only API
npm run dev:api

# Start only Web
npm run dev:web

# Build frontend production bundle
npm run build:web

# Open Prisma Studio to visually inspect database rows
cd apps/api && npx prisma studio
```
