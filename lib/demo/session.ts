import { cookies } from "next/headers";
import { createId } from "@/lib/ids";
import { loadDemoDb, saveDemoDb } from "@/lib/demo/db";
import type { Profile } from "@/lib/types";

export const SESSION_COOKIE = "brambleats_session";

export async function getSessionUser(): Promise<Profile | null> {
  const store = await cookies();
  const sessionId = store.get(SESSION_COOKIE)?.value;
  if (!sessionId) return null;
  const db = await loadDemoDb();
  const userId = db.sessions[sessionId];
  if (!userId) return null;
  return db.users.find((user) => user.id === userId) ?? null;
}

export async function createSession(userId: string) {
  const db = await loadDemoDb();
  const sessionId = createId("sess");
  db.sessions[sessionId] = userId;
  await saveDemoDb(db);
  const store = await cookies();
  store.set(SESSION_COOKIE, sessionId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
}

export async function clearSession() {
  const store = await cookies();
  const sessionId = store.get(SESSION_COOKIE)?.value;
  if (sessionId) {
    const db = await loadDemoDb();
    delete db.sessions[sessionId];
    await saveDemoDb(db);
  }
  store.delete(SESSION_COOKIE);
}
