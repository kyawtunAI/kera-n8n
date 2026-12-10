import "server-only";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

/** Returns the signed-in user's id, or null if not authenticated. */
export async function requireUserId(): Promise<string | null> {
  const session = await getSession();
  return session?.userId ?? null;
}

export function unauthorized() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

export function badRequest(details?: unknown) {
  return NextResponse.json({ error: "Invalid input", details }, { status: 400 });
}

export function notFound() {
  return NextResponse.json({ error: "Not found" }, { status: 404 });
}

/** Parse "yyyy-mm-dd" (or empty) into a Date or null. */
export function parseDate(value?: string | null): Date | null {
  if (!value) return null;
  const d = new Date(value + "T00:00:00.000Z");
  return isNaN(d.getTime()) ? null : d;
}
