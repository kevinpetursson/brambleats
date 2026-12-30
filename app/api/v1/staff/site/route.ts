import { forbid, json, requireUser } from "@/lib/api";
import { loadDemoDb, saveDemoDb } from "@/lib/demo/db";
import { canChangeSiteSettings } from "@/lib/permissions";

export async function GET() {
  const { user, response } = await requireUser();
  if (!user) return response;
  const denied = forbid(user, canChangeSiteSettings(user), "Only an Owner can change site settings.");
  if (denied) return denied;
  const db = await loadDemoDb();
  return json({ siteName: db.siteName });
}

export async function PUT(request: Request) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const denied = forbid(user, canChangeSiteSettings(user), "Only an Owner can change site settings.");
  if (denied) return denied;
  const body = (await request.json()) as { siteName?: string };
  const db = await loadDemoDb();
  db.siteName = body.siteName?.trim() || db.siteName;
  await saveDemoDb(db);
  return json({ siteName: db.siteName });
}
