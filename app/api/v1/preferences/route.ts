import { error, json, requireUser } from "@/lib/api";
import { defaultPreferences, loadDemoDb, saveDemoDb } from "@/lib/demo/db";
import type { Preferences } from "@/lib/types";

export async function PUT(request: Request) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const body = (await request.json()) as Partial<Preferences>;
  const db = await loadDemoDb();
  const current = db.preferences[user.id] ?? defaultPreferences(user.id);
  const days = Number(body.planDays ?? current.planDays);
  if (days < 1 || days > 31) return error("Plan length must be between 1 and 31 days.");
  db.preferences[user.id] = {
    ...current,
    ...body,
    userId: user.id,
    householdSize: Math.max(1, Number(body.householdSize ?? current.householdSize)),
    planDays: days,
    likes: body.likes ?? current.likes,
    dislikes: body.dislikes ?? current.dislikes,
    restrictions: body.restrictions ?? current.restrictions,
    calendarProvider: body.calendarProvider === undefined ? current.calendarProvider : body.calendarProvider,
    unitSystem: body.unitSystem === "imperial" ? "imperial" : body.unitSystem === "metric" ? "metric" : current.unitSystem ?? "metric",
  };
  const profile = db.users.find((item) => item.id === user.id);
  if (profile) profile.setupComplete = true;
  await saveDemoDb(db);
  return json({ preferences: db.preferences[user.id] });
}
