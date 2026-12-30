import { error, forbid, json, requireUser } from "@/lib/api";
import { loadDemoDb, recordRoleChange, saveDemoDb } from "@/lib/demo/db";
import { canAssignHelperScopes } from "@/lib/permissions";
import type { HelperScope } from "@/lib/types";

export async function GET() {
  const { user, response } = await requireUser();
  if (!user) return response;
  const denied = forbid(user, canAssignHelperScopes(user), "Only a Lead or above can assign helper scopes.");
  if (denied) return denied;
  const db = await loadDemoDb();
  return json({
    helpers: db.users.filter((item) => item.level === "helper" || item.level === "member"),
  });
}

export async function POST(request: Request) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const denied = forbid(user, canAssignHelperScopes(user), "Only a Lead or above can assign helper scopes.");
  if (denied) return denied;
  const body = (await request.json()) as { userId?: string; scopes?: HelperScope[] };
  const db = await loadDemoDb();
  const target = db.users.find((item) => item.id === body.userId);
  if (!target) return error("Person not found.", 404);
  if (target.level === "admin" || target.level === "owner" || target.level === "lead") {
    return error("Leads and above do not use helper scopes.");
  }
  target.level = "helper";
  target.scopes = body.scopes ?? [];
  recordRoleChange(db, user.id, target.id, `scopes:${target.scopes.join(",")}`);
  await saveDemoDb(db);
  return json({ user: target });
}
