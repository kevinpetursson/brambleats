import { error, json } from "@/lib/api";
import { findUserByEmail, loadDemoDb } from "@/lib/demo/db";
import { createSession } from "@/lib/demo/session";
import { isDemoMode } from "@/lib/env";

export async function POST(request: Request) {
  if (!isDemoMode()) {
    return error("Demo sign-in is only available when Supabase keys are missing.", 400);
  }
  const body = (await request.json()) as { email?: string };
  if (!body.email) return error("Enter an email.");
  const db = await loadDemoDb();
  const user = findUserByEmail(db, body.email);
  if (!user) return error("That demo account was not found.", 404);
  await createSession(user.id);
  return json({ user });
}
