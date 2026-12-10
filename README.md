# K-Era N8N — Subscription & Expense Automation (SaaS)

A multi-tenant web app where each user signs up, tracks their company's SaaS / cloud /
AI-API subscriptions, and gets automated **budget**, **renewal** and **monthly report**
alerts via **Telegram** and **email** — powered by an **n8n** automation engine behind a
Next.js backend.

> This is the multi-user SaaS evolution of the single-tenant *K-Era SubscriptionSpendAI*
> n8n portfolio project. The n8n workflows remain the automation engine; a Next.js backend
> adds authentication, per-user data isolation and a settings UI in front.

## Architecture

```
Browser ──▶ Next.js app (auth, dashboard, settings)  ──▶  Neon Postgres
                        │  (secret-signed webhooks)          ▲
                        ▼                                    │
                  n8n automation engine  ───────────────────┘
             (budget / renewal / monthly report jobs)
```

- **Frontend + backend:** Next.js 16 (App Router) + Tailwind v4
- **Database:** Neon Postgres via Prisma 7 (pg driver adapter)
- **Auth:** email + password, bcrypt-hashed, signed-JWT session in an httpOnly cookie
- **Email alerts:** Resend (app sends to each user's chosen address)
- **Telegram alerts:** each user's own bot (token stored encrypted at rest)
- **Automation:** n8n (scheduled + event-driven workflows) — added in a later phase

## Build status

| Phase | Scope | Status |
|------|-------|--------|
| 1 | Scaffold, Prisma schema, auth (signup/login/logout), protected dashboard shell | ✅ done |
| 2 | Per-user subscriptions & departments CRUD + live dashboard | ✅ done |
| 3 | Settings page (Telegram + email alert prefs, encrypted token) | ✅ done |
| 4 | n8n integration (secured cron endpoints, scheduled alert workflows) | ✅ done |
| 5 | Deploy (Vercel + Neon + n8n host) | ⬜ next |

## Automation (n8n)

n8n runs the scheduled jobs by calling the app's **secret-protected cron endpoints**
(the app owns the data, decryption and sending logic — n8n just triggers on schedule).
See [`n8n/README.md`](n8n/README.md) for import & setup.

| Endpoint | Schedule | Purpose |
|----------|----------|---------|
| `POST /api/cron/budget` | daily | alert users whose department spend ≥ 70% of budget |
| `POST /api/cron/renewals` | daily | alert on subs renewing in 30 / 7 / 1 days or expired (once per bucket) |
| `POST /api/cron/report` | monthly | snapshot spend + send a monthly report |

Each requires the `x-webhook-secret` header (= `N8N_WEBHOOK_SECRET`). Alerts go to each
user's Telegram (own bot) and email (Resend), honouring their Settings toggles.

## Setup

### 1. Create a Neon database
1. Sign up at **https://neon.tech** → create a project.
2. Open **Connect** and copy the connection string. Use the **direct** (non-pooled)
   string for local dev — it works for schema push and the app.

### 2. Configure environment
```bash
cp .env.example .env
```
Then edit `.env` and paste your Neon string into `DATABASE_URL`. `AUTH_SECRET` and
`ENCRYPTION_KEY` are already generated for you. (Resend / n8n values come in later phases.)

### 3. Push the schema to Neon
```bash
npx prisma db push
```
This creates all tables. (Optional: `npx prisma studio` to browse data.)

### 4. Run the app
```bash
npm run dev
```
Open **http://localhost:3000** → you'll land on the login page. Click **Create an
account**, sign up, and you're in the dashboard.

## Project structure
```
prisma/schema.prisma      # data model (users, subscriptions, departments, histories)
prisma.config.ts          # Prisma 7 config (connection URL)
src/lib/prisma.ts         # Prisma client (pg adapter, singleton)
src/lib/auth.ts           # sessions: hash/verify password, sign/read JWT cookie
src/lib/crypto.ts         # AES-256-GCM for encrypting stored secrets
src/lib/validation.ts     # zod input schemas
src/app/api/auth/*        # signup / login / logout route handlers
src/app/(auth)/*          # login & signup pages
src/app/dashboard/*       # protected dashboard + settings (auth-gated layout)
src/components/*          # AuthForm, LogoutButton
```

## Scripts
```bash
npm run dev      # dev server
npm run build    # production build
npm start        # run the production build
npx prisma db push   # sync schema → database
npx prisma studio    # visual data browser
```
