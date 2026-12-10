# Deploying K-Era SubscriptionAI

Three pieces go to three places:

| Piece | Host | Why |
|-------|------|-----|
| **Next.js app** | **Vercel** | serverless, auto-builds from GitHub |
| **Database** | **Neon** | already cloud Postgres |
| **n8n** | **always-on server** (Railway / Render / VPS / n8n Cloud) | n8n can't run on serverless |

---

## A. Push the code to GitHub
Vercel deploys from a Git repo.

```bash
# from the project root
git add -A
git commit -m "K-Era N8N app"
# create an empty repo on github.com, then:
git remote add origin https://github.com/<you>/kera-n8n.git
git branch -M main
git push -u origin main
```

> `.env` is git-ignored and must **never** be committed. Only `.env.example` ships.

---

## B. Deploy the app to Vercel
1. Go to **vercel.com → Add New → Project** and import your GitHub repo.
2. Framework is auto-detected (Next.js). Leave build settings default —
   `prisma generate` runs automatically via the `postinstall` script.
3. Add **Environment Variables** (Project → Settings → Environment Variables):

| Variable | Value |
|----------|-------|
| `DATABASE_URL` | your Neon **pooled** connection string (the one with `-pooler`) |
| `AUTH_SECRET` | a fresh 32-byte hex (`node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`) |
| `ENCRYPTION_KEY` | 32-byte hex — **see the note below if you reuse the same database** |
| `RESEND_API_KEY` | your Resend key |
| `EMAIL_FROM` | `K-Era Alerts <alerts@yourdomain.com>` (after you verify a domain) |
| `N8N_WEBHOOK_SECRET` | a shared secret (also set in n8n, below) |

4. Click **Deploy**. You'll get a URL like `https://kera-n8n.vercel.app`.

> ⚠️ **ENCRYPTION_KEY + shared database:** stored Telegram tokens are encrypted with
> this key. If production uses the **same Neon database** as dev, the `ENCRYPTION_KEY`
> **must be identical** to your dev `.env`, or existing tokens won't decrypt. For a clean
> split, create a **separate Neon project/branch** for production and run `npx prisma db push`
> against it (set `DATABASE_URL` to the prod string locally, push, then revert).

---

## C. Email: verify a domain (for real recipients)
Until you verify a domain, Resend only delivers to **your own Resend signup email**.
To email any user:
1. **resend.com → Domains → Add Domain**, add the DNS records they give you.
2. Set `EMAIL_FROM` to an address on that domain (e.g. `alerts@yourdomain.com`) in Vercel.
3. Redeploy.

---

## D. Host n8n (the automation engine)
n8n needs an always-on host. Easiest options:

- **Railway / Render** — deploy the official `n8nio/n8n` Docker image (few clicks).
- **A small VPS** (Hetzner / DigitalOcean) — `docker run` the n8n image.
- **n8n Cloud** — fully managed (paid), nothing to run yourself.

Then:
1. Set two env vars on the n8n host:
   | n8n env var | Value |
   |-------------|-------|
   | `APP_URL` | your Vercel URL, e.g. `https://kera-n8n.vercel.app` |
   | `APP_WEBHOOK_SECRET` | same value as `N8N_WEBHOOK_SECRET` in Vercel |
2. **Import** the three workflows from `n8n/` (Workflows → Import from File).
3. **Activate** each one. The schedules now fire against your live app 24/7.

Full n8n details: [`n8n/README.md`](n8n/README.md).

---

## E. Post-deploy checklist
- [ ] Sign up a real account on the live URL → add departments & subscriptions
- [ ] Settings → connect Telegram (bot token + chat ID) → Send test message
- [ ] Settings → set alert email → Send test email (needs verified domain for non-owner addresses)
- [ ] Trigger a cron endpoint with the secret to confirm alerts fire
- [ ] Activate the n8n workflows
- [ ] Rotate any secret that was shared in plain text during development

## Production notes
- `DATABASE_URL` must be the **pooled** Neon string on Vercel (serverless opens many
  short-lived connections). The pg adapter talks to Neon's pooler fine.
- Session cookies are automatically `Secure` in production (HTTPS only).
- The cron endpoints are protected by `N8N_WEBHOOK_SECRET` — keep it secret.
