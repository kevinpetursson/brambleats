import { error, json, requireUser } from "@/lib/api";
import { defaultPreferences, loadDemoDb, saveDemoDb } from "@/lib/demo/db";
import { sortGroceryItems } from "@/lib/grocery";
import { createId } from "@/lib/ids";
import { GROCERY_CATEGORIES } from "@/lib/seed/catalog";

export async function POST(request: Request) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const body = (await request.json()) as { name?: string };
  const name = body.name?.trim() ?? "";
  if (!name) return error("Add an item name.");
  const db = await loadDemoDb();
  const list = db.groceryLists.find((item) => item.userId === user.id);
  if (!list) return error("Generate a meal plan first.", 404);
  const preferences = db.preferences[user.id] ?? defaultPreferences(user.id);
  const aisleOrder =
    db.aisles.find((row) => row.locationId === preferences.selectedLocationId && row.status === "validated") ??
    null;
  list.items.push({
    id: createId("gitem"),
    name,
    quantity: 1,
    unit: "item",
    displayQuantity: name,
    category: "other",
    aisle:
      aisleOrder?.aisles.find((row) => row.category === "other")?.aisle ??
      GROCERY_CATEGORIES.find((row) => row.id === "other")?.label ??
      "Other",
    recipeTitles: ["Added by you"],
    checked: false,
    pantryNote: null,
    custom: true,
    packages: 1,
    computedPackages: 1,
    manualPackages: null,
    packageLabel: name,
    packageSize: 1,
    packageUnit: "each",
    haveAtHome: false,
    buyAnyway: false,
    recipeNeedChanged: false,
  });
  list.items = sortGroceryItems(list.items, preferences.arrangement);
  list.updatedAt = new Date().toISOString();
  await saveDemoDb(db);
  return json({ list });
}
