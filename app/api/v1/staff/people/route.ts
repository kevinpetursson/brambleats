import { error, forbid, json, requireUser } from "@/lib/api";
import { loadDemoDb, recordRoleChange, saveDemoDb } from "@/lib/demo/db";
import { canManageAdmins, canManagePeople } from "@/lib/permissions";
import type { StaffLevel } from "@/lib/types";

export async function GET() {
  const { user, response } = await requireUser();
  if (!user) return response;
  const denied = forbid(user, canManagePeople(user), "Only an Admin or Owner can manage people.");
  if (denied) return denied;
  const db = await loadDemoDb();
  return json({ users: db.users });
}

export async function POST(request: Request) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const denied = forbid(user, canManagePeople(user), "Only an Admin or Owner can manage people.");
  if (denied) return denied;
  const body = (await request.json()) as { userId?: string; level?: StaffLevel };
  const db = await loadDemoDb();
  const target = db.users.find((item) => item.id === body.userId);
  if (!target || !body.level) return error("Choose a person and level.");
  if ((body.level === "admin" || body.level === "owner" || target.level === "admin" || target.level === "owner") && !canManageAdmins(user)) {
    return error("Only an Owner can assign or remove Admin or Owner.", 403);
  }
  if (body.level !== "helper") target.scopes = [];
  target.level = body.level;
  recordRoleChange(db, user.id, target.id, `level:${body.level}`);
  await saveDemoDb(db);
  return json({ user: target });
}
