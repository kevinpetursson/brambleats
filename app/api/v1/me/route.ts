import { json } from "@/lib/api";
import { defaultPreferences, loadDemoDb } from "@/lib/demo/db";
import { getSessionUser } from "@/lib/demo/session";
import { isDemoMode } from "@/lib/env";
import { staffLinks } from "@/lib/permissions";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return json({ user: null, demoMode: isDemoMode() });
  const db = await loadDemoDb();
  const preferences = db.preferences[user.id] ?? defaultPreferences(user.id);
  return json({
    user: { ...user, preferences },
    demoMode: isDemoMode(),
    staffLinks: staffLinks(user),
  });
}
