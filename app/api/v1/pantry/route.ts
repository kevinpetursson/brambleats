import { error, json, requireUser } from "@/lib/api";
import { currentPlan, loadDemoDb, refreshGroceryList, saveDemoDb } from "@/lib/demo/db";
import { createId } from "@/lib/ids";
import { normalizeName } from "@/lib/units";

export async function GET() {
  const { user, response } = await requireUser();
  if (!user) return response;
  const db = await loadDemoDb();
  return json({ items: db.pantry.filter((item) => item.userId === user.id) });
}

export async function POST(request: Request) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const body = (await request.json()) as { name?: string };
  const name = body.name?.trim() ?? "";
  if (!name) return error("Add an item name.");
  const db = await loadDemoDb();
  const exists = db.pantry.some(
    (item) => item.userId === user.id && normalizeName(item.name) === normalizeName(name),
  );
  if (!exists) {
    db.pantry.push({
      id: createId("pantry"),
      userId: user.id,
      name,
      quantity: 1,
      unit: "on hand",
    });
  }
  if (currentPlan(db, user.id)) refreshGroceryList(db, user.id);
  await saveDemoDb(db);
  return json({ items: db.pantry.filter((item) => item.userId === user.id) });
}

export async function DELETE(request: Request) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const body = (await request.json()) as { id?: string; name?: string };
  const db = await loadDemoDb();
  const before = db.pantry.length;
  db.pantry = db.pantry.filter((item) => {
    if (item.userId !== user.id) return true;
    if (body.id) return item.id !== body.id;
    if (body.name) return normalizeName(item.name) !== normalizeName(body.name);
    return true;
  });
  if (db.pantry.length === before && (body.id || body.name)) return error("That pantry item is not here.", 404);
  if (currentPlan(db, user.id)) refreshGroceryList(db, user.id);
  await saveDemoDb(db);
  return json({ items: db.pantry.filter((item) => item.userId === user.id) });
}
