import { error, json, requireUser } from "@/lib/api";
import { loadDemoDb, saveDemoDb } from "@/lib/demo/db";
import { applyGroceryPackages } from "@/lib/grocery";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const { id } = await context.params;
  const body = (await request.json()) as {
    checked?: boolean;
    packages?: number;
    resetQuantity?: boolean;
  };
  const db = await loadDemoDb();
  const list = db.groceryLists.find((item) => item.userId === user.id);
  if (!list) return error("No grocery list yet.", 404);
  const item = list.items.find((row) => row.id === id);
  if (!item) return error("Item not found.", 404);

  if (typeof body.checked === "boolean") {
    item.checked = body.checked;
    if (item.haveAtHome) item.buyAnyway = !body.checked;
    item.pantryNote = item.haveAtHome
      ? item.buyAnyway
        ? "Marked at home, buying anyway"
        : "Already at home"
      : null;
  }
  if (body.resetQuantity) {
    applyGroceryPackages(item, item.computedPackages ?? 1, false);
  } else if (typeof body.packages === "number" && Number.isFinite(body.packages)) {
    applyGroceryPackages(item, body.packages, true);
  }

  list.updatedAt = new Date().toISOString();
  await saveDemoDb(db);
  return json({ item, list });
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const { id } = await context.params;
  const db = await loadDemoDb();
  const list = db.groceryLists.find((item) => item.userId === user.id);
  if (!list) return error("No grocery list yet.", 404);
  const item = list.items.find((row) => row.id === id);
  if (!item) return error("Item not found.", 404);
  if (!item.custom) return error("Only items you added can be removed.");
  list.items = list.items.filter((row) => row.id !== id);
  list.updatedAt = new Date().toISOString();
  await saveDemoDb(db);
  return json({ list });
}
