"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

/* Reveal-on-scroll: adds `.in` to any `.reveal` element when it enters view. */
function useScrollReveal() {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>(".reveal"));
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.15 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

function Icon({ path, className = "" }: { path: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}
      strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d={path} />
    </svg>
  );
}

const I = {
  bolt: "M13 2 3 14h7l-1 8 10-12h-7l1-8Z",
  wallet: "M3 7h15a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Zm0 0 2.5-3.2A2 2 0 0 1 7 3h9M16 13h2",
  refresh: "M21 12a9 9 0 1 1-2.6-6.4M21 3v5h-5",
  chart: "M4 20V10m6 10V4m6 16v-7m6 7V8",
  bell: "M6 9a6 6 0 1 1 12 0c0 5 2 6 2 6H4s2-1 2-6M10 20a2 2 0 0 0 4 0",
  shield: "M12 3 5 6v5c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3Z",
  send: "M22 2 11 13M22 2l-7 20-4-9-9-4 20-7Z",
  check: "M20 6 9 17l-5-5",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 8 0 0 1 16 0",
  clock: "M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
};

export default function Landing({ authed }: { authed: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  useScrollReveal();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const primaryHref = authed ? "/dashboard" : "/signup";
  const primaryLabel = authed ? "Go to dashboard" : "Get started free";

  return (
    <div className="flex min-h-full flex-col overflow-x-hidden">
      {/* ---------- Nav ---------- */}
      <header
        className={`sticky top-0 z-50 transition-all ${
          scrolled ? "border-b border-border bg-surface/80 backdrop-blur" : "bg-transparent"
        }`}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="text-lg font-bold tracking-tight">
            K-Era <span className="text-accent">SubscriptionAI</span>
          </Link>
          <nav className="hidden items-center gap-6 text-sm text-muted sm:flex">
            <a href="#how" className="hover:text-[var(--text)]">How it works</a>
            <a href="#features" className="hover:text-[var(--text)]">Features</a>
            <a href="#flow" className="hover:text-[var(--text)]">Automation</a>
          </nav>
          <div className="flex items-center gap-2">
            {!authed && (
              <Link href="/login" className="btn btn-ghost text-sm">Log in</Link>
            )}
            <Link href={primaryHref} className="btn btn-primary text-sm">{primaryLabel}</Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* ---------- Hero ---------- */}
        <section className="relative isolate overflow-hidden">
          {/* animated golden aurora background */}
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            <div className="animate-aurora absolute -top-40 left-1/4 h-[32rem] w-[32rem] rounded-full blur-3xl"
              style={{ background: "radial-gradient(circle, rgba(246,196,69,0.45), transparent 60%)" }} />
            <div className="animate-aurora absolute top-10 right-0 h-[28rem] w-[28rem] rounded-full blur-3xl"
              style={{ background: "radial-gradient(circle, rgba(227,164,0,0.35), transparent 60%)", animationDelay: "-7s" }} />
            <div className="absolute inset-0"
              style={{ backgroundImage: "radial-gradient(rgba(42,36,18,0.05) 1px, transparent 1px)", backgroundSize: "22px 22px", maskImage: "linear-gradient(to bottom, black, transparent 80%)" }} />
          </div>

          <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-20 md:grid-cols-2 md:py-28">
            <div>
              <span className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-border bg-surface/70 px-3 py-1 text-xs font-medium text-muted backdrop-blur">
                <Icon path={I.bolt} className="h-3.5 w-3.5 text-accent" /> Automated with n8n
              </span>
              <h1 className="animate-fade-up d1 mt-5 text-4xl font-extrabold leading-tight tracking-tight md:text-6xl">
                Your subscriptions,<br /><span className="gold-text">on autopilot.</span>
              </h1>
              <p className="animate-fade-up d2 mt-5 max-w-xl text-lg text-muted">
                K-Era SubscriptionAI centralises every SaaS, cloud and AI-API subscription —
                then automatically watches budgets, renewals and monthly spend, and pings you
                on <b className="text-[var(--text)]">Telegram &amp; email</b> before money slips away.
              </p>
              <div className="animate-fade-up d3 mt-8 flex flex-wrap gap-3">
                <Link href={primaryHref} className="btn btn-primary px-5 py-3 text-base">
                  {primaryLabel} <Icon path="M5 12h14M13 6l6 6-6 6" className="h-4 w-4" />
                </Link>
                {!authed && (
                  <Link href="/login" className="btn btn-ghost px-5 py-3 text-base">Log in</Link>
                )}
              </div>
              <div className="animate-fade-up d4 mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted">
                <span className="inline-flex items-center gap-1.5"><Icon path={I.check} className="h-4 w-4 text-ok" /> Budget &amp; renewal alerts</span>
                <span className="inline-flex items-center gap-1.5"><Icon path={I.check} className="h-4 w-4 text-ok" /> Multi-user &amp; private</span>
                <span className="inline-flex items-center gap-1.5"><Icon path={I.check} className="h-4 w-4 text-ok" /> Telegram + Email</span>
              </div>
            </div>

            {/* floating dashboard mock */}
            <div className="animate-fade-up d3 relative">
              <div className="animate-float card p-5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold">Dashboard</span>
                  <span className="rounded-full bg-surface-2 px-2 py-0.5 text-xs text-muted">this month</span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-border bg-surface-2 p-3">
                    <div className="text-xs text-muted">Monthly spend</div>
                    <div className="text-2xl font-bold">$2,340</div>
                  </div>
                  <div className="rounded-xl border border-border bg-surface-2 p-3">
                    <div className="text-xs text-muted">Active subs</div>
                    <div className="text-2xl font-bold">12</div>
                  </div>
                </div>
                <div className="mt-4">
                  <div className="flex justify-between text-xs text-muted"><span>Marketing budget</span><span>85%</span></div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-surface-2">
                    <div className="h-full rounded-full" style={{ width: "85%", background: "linear-gradient(90deg,#e3a400,#f6c445)" }} />
                  </div>
                </div>
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-border bg-surface-2 p-3">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--accent)] text-[13px]">⚠️</span>
                  <div className="text-xs"><b>Budget alert</b> — Marketing at 85% of budget</div>
                </div>
              </div>
              {/* floating telegram ping */}
              <div className="animate-float card absolute -bottom-6 -left-6 hidden items-center gap-2 p-3 sm:flex" style={{ animationDelay: "-3s" }}>
                <span className="grid h-8 w-8 place-items-center rounded-full bg-[var(--accent)] text-[var(--text)]"><Icon path={I.send} className="h-4 w-4" /></span>
                <div className="text-xs"><b>Telegram</b><br /><span className="text-muted">🔔 Figma renews in 7 days</span></div>
              </div>
            </div>
          </div>
        </section>

        {/* ---------- Trust strip ---------- */}
        <section className="border-y border-border bg-surface/60">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-10 gap-y-3 px-6 py-5 text-sm font-medium text-muted">
            <span>Tracks</span>
            <span className="text-[var(--text)]">SaaS tools</span>
            <span className="text-[var(--text)]">Cloud services</span>
            <span className="text-[var(--text)]">AI&nbsp;APIs</span>
            <span>·</span>
            <span>Alerts via Telegram &amp; Email</span>
          </div>
        </section>

        {/* ---------- What is it ---------- */}
        <section className="mx-auto max-w-4xl px-6 py-20 text-center">
          <p className="reveal text-sm font-semibold uppercase tracking-wider text-accent">What is it</p>
          <h2 className="reveal d1 mt-3 text-3xl font-bold tracking-tight md:text-4xl">
            Stop losing money to forgotten subscriptions
          </h2>
          <p className="reveal d2 mx-auto mt-5 max-w-2xl text-lg text-muted">
            Teams quietly bleed cash on tools nobody cancelled and renewals nobody saw coming.
            K-Era SubscriptionAI is a self-serve web app that puts every subscription in one place
            and turns &ldquo;did anyone cancel that?&rdquo; into <b className="text-[var(--text)]">automatic alerts</b>.
          </p>
        </section>

        {/* ---------- How it works ---------- */}
        <section id="how" className="bg-surface/50 py-20">
          <div className="mx-auto max-w-6xl px-6">
            <div className="text-center">
              <p className="reveal text-sm font-semibold uppercase tracking-wider text-accent">How it works</p>
              <h2 className="reveal d1 mt-3 text-3xl font-bold tracking-tight md:text-4xl">Live in four steps</h2>
            </div>
            <div className="mt-14 grid gap-6 md:grid-cols-4">
              {[
                { n: "1", icon: I.user, t: "Sign up & add subs", d: "Create an account and log your SaaS, cloud and AI-API subscriptions." },
                { n: "2", icon: I.wallet, t: "Set budgets", d: "Give each department a budget and connect your Telegram bot or email." },
                { n: "3", icon: I.clock, t: "Automation runs", d: "n8n triggers the checks every morning — budgets, renewals, monthly report." },
                { n: "4", icon: I.bell, t: "Get alerted", d: "You're pinged the moment something needs attention. No dashboards to babysit." },
              ].map((s, i) => (
                <div key={s.n} className={`reveal d${i + 1} card relative p-6`}>
                  <span className="absolute -top-3 left-6 grid h-8 w-8 place-items-center rounded-full bg-[var(--accent)] text-sm font-bold text-[var(--text)]">{s.n}</span>
                  <Icon path={s.icon} className="mt-3 h-8 w-8 text-accent" />
                  <h3 className="mt-4 font-semibold">{s.t}</h3>
                  <p className="mt-2 text-sm text-muted">{s.d}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- Features ---------- */}
        <section id="features" className="mx-auto max-w-6xl px-6 py-20">
          <div className="text-center">
            <p className="reveal text-sm font-semibold uppercase tracking-wider text-accent">Features</p>
            <h2 className="reveal d1 mt-3 text-3xl font-bold tracking-tight md:text-4xl">Everything, handled automatically</h2>
          </div>
          <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: I.wallet, t: "Budget alerts", d: "Get warned the instant a department crosses 70% of its budget — before it's over." },
              { icon: I.refresh, t: "Renewal reminders", d: "Heads-up at 30, 7 and 1 day before a subscription renews, or when it's overdue." },
              { icon: I.chart, t: "Monthly reports", d: "A tidy spend summary on the 1st of every month, with month-over-month change." },
              { icon: I.bolt, t: "Instant registration alert", d: "The moment a new subscription is added, you get a Telegram ping." },
              { icon: I.shield, t: "Private & secure", d: "Multi-tenant isolation — each user sees only their data. Tokens encrypted at rest." },
              { icon: I.send, t: "Telegram + Email", d: "Alerts go to your own Telegram bot and your inbox. You choose the channels." },
            ].map((f, i) => (
              <div key={f.t} className={`reveal d${(i % 3) + 1} card group p-6 transition-all hover:-translate-y-1 hover:shadow-lg`}>
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-surface-2 text-accent transition-colors group-hover:bg-[var(--accent)] group-hover:text-[var(--text)]">
                  <Icon path={f.icon} className="h-6 w-6" />
                </span>
                <h3 className="mt-4 font-semibold">{f.t}</h3>
                <p className="mt-2 text-sm text-muted">{f.d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* ---------- Automation flow ---------- */}
        <section id="flow" className="bg-surface/50 py-20">
          <div className="mx-auto max-w-5xl px-6 text-center">
            <p className="reveal text-sm font-semibold uppercase tracking-wider text-accent">Under the hood</p>
            <h2 className="reveal d1 mt-3 text-3xl font-bold tracking-tight md:text-4xl">Automation that runs itself</h2>
            <p className="reveal d2 mx-auto mt-4 max-w-2xl text-muted">
              A scheduler (n8n) wakes up on time and asks the app to do the work. The app reads your
              data and sends each user their own alerts — nothing to keep open, nothing to remember.
            </p>

            <div className="reveal d2 mt-12 flex flex-col items-stretch justify-center gap-4 md:flex-row md:items-center">
              {[
                { icon: I.clock, t: "n8n", s: "schedules the run" },
                { icon: I.bolt, t: "App", s: "reads data & decides" },
                { icon: I.chart, t: "Database", s: "your subscriptions" },
                { icon: I.send, t: "You", s: "Telegram & Email" },
              ].map((node, i, arr) => (
                <div key={node.t} className="flex flex-1 items-center gap-4 md:flex-col">
                  <div className="card flex w-full items-center gap-3 p-4 md:flex-col md:text-center">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--accent)] text-[var(--text)]">
                      <Icon path={node.icon} className="h-5 w-5" />
                    </span>
                    <div className="text-left md:text-center">
                      <div className="font-semibold">{node.t}</div>
                      <div className="text-xs text-muted">{node.s}</div>
                    </div>
                  </div>
                  {i < arr.length - 1 && (
                    <svg className="h-6 w-6 shrink-0 rotate-90 text-accent md:h-5 md:w-10 md:rotate-0" viewBox="0 0 40 20" fill="none" aria-hidden>
                      <line className="flow-line" x1="2" y1="10" x2="34" y2="10" stroke="currentColor" strokeWidth="2" />
                      <path d="M30 4l8 6-8 6" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- Tech stack ---------- */}
        <section className="mx-auto max-w-6xl px-6 py-16 text-center">
          <p className="reveal text-sm text-muted">Built with a modern, production-grade stack</p>
          <div className="reveal d1 mt-6 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm font-semibold text-muted">
            {["Next.js", "React", "TypeScript", "Prisma", "Neon", "n8n", "Vercel", "Railway"].map((t) => (
              <span key={t} className="transition-colors hover:text-accent">{t}</span>
            ))}
          </div>
        </section>

        {/* ---------- Final CTA ---------- */}
        <section className="mx-auto max-w-6xl px-6 pb-24">
          <div className="reveal relative overflow-hidden rounded-3xl border border-border bg-surface p-10 text-center md:p-16">
            <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 opacity-70"
              style={{ background: "radial-gradient(60% 120% at 50% 0%, rgba(246,196,69,0.35), transparent 70%)" }} />
            <h2 className="text-3xl font-bold tracking-tight md:text-4xl">Take control of your subscription spend</h2>
            <p className="mx-auto mt-4 max-w-xl text-muted">
              Set it up once and let the automation do the watching. Free to start.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href={primaryHref} className="btn btn-primary px-6 py-3 text-base">
                {primaryLabel} <Icon path="M5 12h14M13 6l6 6-6 6" className="h-4 w-4" />
              </Link>
              {!authed && <Link href="/login" className="btn btn-ghost px-6 py-3 text-base">Log in</Link>}
            </div>
          </div>
        </section>
      </main>

      {/* ---------- Footer ---------- */}
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-6 py-8 text-sm text-muted sm:flex-row">
          <span className="font-semibold text-[var(--text)]">K-Era <span className="text-accent">SubscriptionAI</span></span>
          <span>Subscription &amp; expense automation · built with n8n</span>
        </div>
      </footer>
    </div>
  );
}
