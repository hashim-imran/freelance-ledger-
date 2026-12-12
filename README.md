# FreelanceLedger — Freelancer Invoice & Expense Tracker

[![Live Demo](https://img.shields.io/badge/Live_Demo-freelance--ledger--tau.vercel.app-059669?style=for-the-badge&logo=vercel&logoColor=white)](https://freelance-ledger-tau.vercel.app/)

![CI](https://github.com/hashim-imran/freelance-ledger-/actions/workflows/ci.yml/badge.svg)
![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)

🔗 **Live Application:** https://freelance-ledger-tau.vercel.app/

A full-stack **Invoice, Client & Expense Management SaaS** built for freelancers and small agencies using **Next.js (App Router), TypeScript, Tailwind CSS, Prisma ORM, and PostgreSQL**.

---

## Key Features

- **Real Multi-User Authentication:** Sign up, sign in, and sign out backed by PostgreSQL sessions, `httpOnly` cookies, `scrypt` salted password hashing, and sliding-window rate limiting.
- **Strict Tenant Isolation:** Every client, invoice, and expense query is scoped server-side to the authenticated user (`401 Unauthorized` on unauthenticated API calls).
- **Client Directory:** Add and manage client contact & billing information.
- **Itemized Invoicing & 1-Click PDF Print:** Create multi-item invoices with integer-cent precision (no floating-point rounding drift), automatic tax calculation, status tracking (`DRAFT → SENT → PAID → OVERDUE`), and a dedicated print/PDF view.
- **Expense Tracking & CSV Export:** Log categorized business expenses and export clean CSV reports.
- **Financial Overview Dashboard:** Real-time KPIs (Paid Revenue, Pending Invoices, Total Expenses, Net Profit & Margin %) plus a 6-month Income vs. Expenses chart.
- **Automated Testing & CI:** Unit tests with **Vitest** and automated **GitHub Actions CI** (typecheck, tests, and production build on every push/PR).

---

## Tech Stack

- **Frontend:** Next.js 15, React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend:** Next.js Route Handlers, Zod runtime validation, Node.js `crypto` (`scrypt` + SHA-256 session tokens)
- **Database:** PostgreSQL + Prisma ORM
- **Testing & DevOps:** Vitest, Docker Compose, GitHub Actions CI, Vercel

---

## Quick Local Setup (with Docker)

1. **Clone & install dependencies:**
   ```bash
   git clone https://github.com/hashim-imran/freelance-ledger-.git
   cd freelance-ledger-
   npm install
   ```

2. **Start PostgreSQL with Docker:**
   ```bash
   docker compose up -d
   ```

3. **Configure environment & sync schema:**
   ```bash
   cp .env.example .env
   npx prisma db push
   ```

4. **Run tests & start development server:**
   ```bash
   npm test
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## Author

Built by **Hashim Imran** — [github.com/hashim-imran](https://github.com/hashim-imran)
