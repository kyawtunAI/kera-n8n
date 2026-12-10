import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import LogoutButton from "@/components/LogoutButton";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <div className="flex min-h-full flex-col">
      <header className="border-b border-border bg-surface/50 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3">
          <Link href="/dashboard" className="text-lg font-bold tracking-tight">
            K-Era <span className="text-accent">SubscriptionAI</span>
          </Link>
          <nav className="hidden items-center gap-1 text-sm sm:flex">
            <Link href="/dashboard" className="rounded-lg px-3 py-1.5 text-muted hover:bg-surface-2 hover:text-[var(--text)]">
              Dashboard
            </Link>
            <Link href="/dashboard/subscriptions" className="rounded-lg px-3 py-1.5 text-muted hover:bg-surface-2 hover:text-[var(--text)]">
              Subscriptions
            </Link>
            <Link href="/dashboard/departments" className="rounded-lg px-3 py-1.5 text-muted hover:bg-surface-2 hover:text-[var(--text)]">
              Departments
            </Link>
            <Link href="/dashboard/settings" className="rounded-lg px-3 py-1.5 text-muted hover:bg-surface-2 hover:text-[var(--text)]">
              Settings
            </Link>
          </nav>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-muted md:inline">{session.email}</span>
            <LogoutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">{children}</main>
    </div>
  );
}
