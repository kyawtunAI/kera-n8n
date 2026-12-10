# K-Era SubscriptionAI — n8n automation layer

n8n is the **automation engine**: it runs on a schedule and calls the app's
secret-protected **cron endpoints**, which do the real work (read Neon per-user,
decrypt each user's Telegram token, send alerts, write history). Secrets and
business logic stay in the app — n8n never touches the database or encryption key.

```
n8n Schedule Trigger ──HTTP POST (x-webhook-secret)──▶  Next.js app  ──▶  Neon + Telegram + Email
```

## Workflows

| File | Schedule | Calls | What it does |
|------|----------|-------|--------------|
| `WF-budget-check.json` | daily 08:00 | `POST /api/cron/budget` | alerts each user whose department spend ≥ 70% of budget |
| `WF-renewal-check.json` | daily 09:00 | `POST /api/cron/renewals` | alerts on subs renewing in 30 / 7 / 1 days or expired (once per bucket) |
| `WF-monthly-report.json` | 1st of month 07:00 | `POST /api/cron/report` | snapshots the month's spend and emails/Telegrams a report |

Each endpoint returns a JSON summary, e.g. `{ "ok": true, "job": "renewals", "renewalsCreated": 1, "delivered": 1 }`.

## Setup

### 1. Start n8n
```bash
npx n8n
```
Open http://localhost:5678.

### 2. Set two n8n environment variables
n8n needs to know where the app is and the shared secret. Set these before starting n8n
(they power the `{{ $env.* }}` expressions in the workflows):

| n8n env var | Value |
|-------------|-------|
| `APP_URL` | `http://localhost:3000` (your Next.js app). If n8n runs in **Docker**, use `http://host.docker.internal:3000`. |
| `APP_WEBHOOK_SECRET` | the **same value** as `N8N_WEBHOOK_SECRET` in the app's `.env` |

PowerShell (same terminal you run `npx n8n` in):
```powershell
$env:APP_URL="http://localhost:3000"
$env:APP_WEBHOOK_SECRET="<paste N8N_WEBHOOK_SECRET from the app .env>"
npx n8n
```

### 3. Import the workflows
In n8n: **Workflows → Import from File** → pick each `WF-*.json` in this folder.

### 4. Activate
Open each workflow and **Publish / activate** it. While your app and n8n are both
running, the schedules will fire automatically — no button presses.

## Test without waiting for the schedule
Run a job on demand (PowerShell):
```powershell
curl -Method POST http://localhost:3000/api/cron/renewals -Headers @{ "x-webhook-secret" = "<N8N_WEBHOOK_SECRET>" }
```
Or in n8n, open a workflow and click **Execute workflow**.

## Notes
- The cron endpoints process **all users** and respect each user's alert toggles
  (Telegram needs a saved bot token + chat ID; email needs `RESEND_API_KEY`).
- Renewal alerts are de-duplicated: each subscription fires at most once per bucket
  (30d / 7d / 1d / expired).
- For production, host n8n on an always-on server (Railway / Render / a small VPS) —
  it can't run on serverless. Point `APP_URL` at your deployed app's URL.
