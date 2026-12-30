import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/demo/session";
import type { Profile } from "@/lib/types";

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status });
}

export function error(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

export async function requireUser() {
  const user = await getSessionUser();
  if (!user) return { user: null, response: error("Sign in to continue.", 401) };
  return { user, response: null };
}

export function forbid(user: Profile | null, allowed: boolean, message = "You cannot open this queue.") {
  if (!user) return error("Sign in to continue.", 401);
  if (!allowed) return error(message, 403);
  return null;
}
