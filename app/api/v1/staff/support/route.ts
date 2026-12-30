import { error, forbid, json, requireUser } from "@/lib/api";
import { currentPlan, loadDemoDb } from "@/lib/demo/db";
import { canSupportLookup } from "@/lib/permissions";

export async function GET(request: Request) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const denied = forbid(user, canSupportLookup(user));
  if (denied) return denied;
  const email = new URL(request.url).searchParams.get("email");
  if (!email) return json({ ok: true });
  const db = await loadDemoDb();
  const member = db.users.find((item) => item.email.toLowerCase() === email.toLowerCase());
  if (!member) return error("Member not found.", 404);
  const plan = currentPlan(db, member.id);
  const list = db.groceryLists.find((item) => item.userId === member.id) ?? null;
  return json({
    member: { email: member.email, displayName: member.displayName },
    plan,
    list,
  });
}
