# K-Era SubscriptionAI — Subscription & Expense Automation (SaaS)

A multi-tenant web app where each user signs up, tracks their company's **SaaS / cloud /
AI-API subscriptions**, and receives automated **budget**, **renewal**, **monthly-report**
and **registration** alerts over **Telegram** and **email** — powered by an **n8n**
automation engine behind a **Next.js** backend.

<p>
  <a href="https://subcheckai.k-era.dev"><img alt="Live demo" src="https://img.shields.io/badge/Live_demo-subcheckai.k--era.dev-0070f3?style=for-the-badge"></a>
</p>

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)
![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-7-2d3748?logo=prisma&logoColor=white)
![Neon](https://img.shields.io/badge/Neon-Postgres-00e599?logo=postgresql&logoColor=white)
![n8n](https://img.shields.io/badge/n8n-automation-ea4b71?logo=n8n&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-deployed-black?logo=vercel)
![Railway](https://img.shields.io/badge/Railway-n8n_host-0b0d0e?logo=railway&logoColor=white)

> **🔗 Live:** <https://subcheckai.k-era.dev> · Status: **in production** (Vercel + Neon + n8n on Railway)

---

## ✨ What it does

Teams waste money on forgotten subscriptions and surprise renewals. K-Era SubscriptionAI centralises
every subscription and turns the "did anyone cancel that?" problem into **automatic alerts**:

- 🔐 **Multi-tenant auth** — email + password, bcrypt-hashed, signed-JWT session in an httpOnly cookie. Each user's data is fully isolated.
- 📊 **Live dashboard** — monthly & annualised spend, spend by department and category, active subscriptions, upcoming renewals.
- 🧾 **Subscriptions & departments CRUD** — track provider, plan, billing cycle, cost, renewal date, owner and department budgets.
- 🔔 **Four automated alerts** (Telegram + email) — see the table below.
- 🔒 **Secrets encrypted at rest** — each user's Telegram bot token is stored with AES-256-GCM.
- 🤖 **n8n automation engine** — scheduled jobs call the app's **secret-protected** cron endpoints; the app owns all data, decryption and sending logic.

---

## 🔔 The alerts

| Alert | Fires from | When | Channel |
|-------|-----------|------|---------|
| 💰 **Budget check** | n8n (schedule) | daily 08:00 | Telegram + email |
| 🔁 **Renewal check** | n8n (schedule) | daily 09:00 — subs renewing in 30 / 7 / 1 days, or expired (once per bucket) | Telegram + email |
| 📊 **Monthly report** | n8n (schedule) | 1st of month 07:00 — spend snapshot + MoM change | Telegram + email |
| 🆕 **Registration** | the app backend | **instantly** when a subscription is added | Telegram |

> The three scheduled alerts are triggered by **n8n**; the registration alert fires
> **directly from the backend** the moment a subscription is saved — no n8n involved.

---

## 🏗️ Architecture

```
                          ┌───────────────────────────────┐
           sign up /      │     Next.js app  (Vercel)      │──▶ 📱 Telegram (user's own bot)
  👤 ──────▶ dashboard ──▶│  auth · dashboard · settings   │
           add subs       │  REST API · cron endpoints     │──▶ 📧 Email (Resend)
                          └───────────────┬───────────────┘
                                          │ Prisma
                                          ▼
                                 🐘  Neon Postgres
                               (app data in `public`,
                                n8n data in `n8n` schema)
                                          ▲
                      x-webhook-secret    │  POST /api/cron/{budget,renewals,report}
                                          │
                          ┌───────────────┴───────────────┐
                          │    n8n automation (Railway)    │
                          │  budget · renewal · report     │
                          │     (schedule triggers)        │
                          └───────────────────────────────┘
```

**Key design choice:** n8n holds **no business logic** — it is purely the *scheduler*. All
computation, decryption and message-sending lives in the Next.js backend, reached over
secret-signed HTTP. A single **Neon** database backs both the app (`public` schema) and n8n
(`n8n` schema), so persistence costs nothing extra.

---

## 🧱 Tech stack

| Layer | Choice |
|-------|--------|
| Frontend + backend | **Next.js 16** (App Router) · **React 19** · **Tailwind v4** |
| Language | **TypeScript 5** |
| Database | **Neon Postgres** via **Prisma 7** (pg driver adapter) |
| Auth | bcrypt + **jose** signed-JWT in httpOnly cookie |
| Validation | **zod 4** |
| Email | **Resend** |
| Telegram | each user's own bot (token AES-256-GCM encrypted) |
| Automation | **n8n** (self-hosted) |
| Hosting | app → **Vercel** · n8n → **Railway** · DB → **Neon** |

---

## 🎬 How it works (example)

```
⏰ 08:00  n8n fires ─▶ POST /api/cron/budget  (x-webhook-secret)
                         │
         app verifies secret ─▶ reads spend from Neon
                         │
         Marketing is at 85% of its $1,000 budget (≥ 70%)
                         │
         ├─▶ 📱 Telegram: "⚠️ Budget alert — 🟠 Marketing: $850/$1,000 (85%)"
         └─▶ 📧 Email:    same message (if enabled in Settings)
```

<!-- 📸 Add screenshots to make this shine for your portfolio:
     1. Drop images in docs/screenshots/ (e.g. dashboard.png, telegram-alert.png)
     2. Uncomment the block below.

## 📸 Screenshots
| Dashboard | Telegram alert |
|-----------|----------------|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Telegram alert](docs/screenshots/telegram-alert.png) |
-->

---

## 🚀 Local development

### 1. Create a Neon database
Sign up at **<https://neon.tech>** → create a project → open **Connect** and copy the
connection string. Use the **direct** (non-pooled) string for local dev.

### 2. Configure environment
```bash
cp .env.example .env
```
Edit `.env`:
- `DATABASE_URL` — your Neon connection string
- `AUTH_SECRET`, `ENCRYPTION_KEY` — pre-generated in the example (regenerate for production)
- `RESEND_API_KEY`, `EMAIL_FROM` — for email alerts (optional locally)
- `N8N_WEBHOOK_SECRET` — shared secret the cron endpoints require

### 3. Push the schema
```bash
npx prisma db push
```

### 4. Run
```bash
npm run dev
```
Open **<http://localhost:3000>**, click **Create an account**, and you're in the dashboard.
Add subscriptions, set budgets, and configure Telegram/email in **Settings**.

---

## ☁️ Deployment

| Piece | Host | Notes |
|-------|------|-------|
| Next.js app | **Vercel** | auto-deploys on push to `main`; set the 6 env vars in the Vercel project |
| Database | **Neon** | one project serves app (`public`) and n8n (`n8n`) via `DB_POSTGRESDB_SCHEMA=n8n` |
| n8n | **Railway** | single `n8nio/n8n` service, persistence via Neon (no volume) |

n8n needs `N8N_BLOCK_ENV_ACCESS_IN_NODE=false` so workflow HTTP nodes can read
`$env.APP_URL` / `$env.APP_WEBHOOK_SECRET`. See [`n8n/README.md`](n8n/README.md) for
workflow import and the full host variable list.

---

## 📁 Project structure

```
prisma/schema.prisma        # data model: users, subscriptions, departments, histories, settings
src/lib/
  prisma.ts                 # Prisma client (pg adapter, singleton)
  auth.ts                   # sessions: hash/verify password, sign/read JWT cookie
  crypto.ts                 # AES-256-GCM for encrypting stored secrets
  webhook.ts                # verifies the x-webhook-secret on cron endpoints
  alerts.ts                 # budget / renewal / monthly-report + registration alert logic
  notify.ts                 # Telegram API + Resend email senders
  dashboard.ts              # per-user spend aggregation
  money.ts · validation.ts · api.ts · serialize.ts   # helpers, zod schemas, DTOs
src/app/
  (auth)/*                  # login & signup pages
  api/auth/*                # signup / login / logout
  api/subscriptions/*       # subscriptions CRUD (POST also fires the registration alert)
  api/departments/*         # departments CRUD
  api/settings/*            # alert preferences + test-telegram / test-email
  api/cron/{budget,renewals,report}   # secret-protected endpoints n8n calls
  dashboard/*               # protected dashboard, subscriptions, departments, settings
src/components/*            # AuthForm, SubscriptionsManager, DepartmentsManager, SettingsManager, LogoutButton
n8n/*                       # importable workflow JSONs + setup guide
```

---

## 🧰 Scripts

```bash
npm run dev          # dev server
npm run build        # production build
npm start            # run the production build
npx prisma db push   # sync schema → database
npx prisma studio    # visual data browser
```

---

<sub>Multi-user SaaS evolution of the single-tenant *K-Era SubscriptionSpendAI* n8n portfolio project.</sub>
