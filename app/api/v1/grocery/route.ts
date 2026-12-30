import { error, json, requireUser } from "@/lib/api";
import { currentPlan, defaultPreferences, loadDemoDb, refreshGroceryList, saveDemoDb } from "@/lib/demo/db";
import { buildGroceryList, formatGroceryItem, sortGroceryItems } from "@/lib/grocery";
import { pantryHasItem } from "@/lib/pantry";
import type { GroceryArrangement, GroceryList, PantryItem } from "@/lib/types";

function listNeedsRefresh(list: GroceryList | null, pantry: PantryItem[]) {
  if (!list) return true;
  if (
    list.items.some(
      (item) =>
        item.packages == null ||
        item.haveAtHome == null ||
        item.computedPackages == null ||
        item.packageSize == null ||
        item.packageUnit == null ||
        item.displayQuantity !== formatGroceryItem(item),
    )
  ) {
    return true;
  }
  const pantryNames = pantry.map((item) => item.name);
  return list.items.some(
    (item) => !item.custom && Boolean(item.haveAtHome) !== pantryHasItem(pantryNames, item.name),
  );
}

export async function GET() {
  const { user, response } = await requireUser();
  if (!user) return response;
  const db = await loadDemoDb();
  const preferences = db.preferences[user.id] ?? defaultPreferences(user.id);
  const pantry = db.pantry.filter((item) => item.userId === user.id);
  let list = db.groceryLists.find((item) => item.userId === user.id) ?? null;
  if (currentPlan(db, user.id) && listNeedsRefresh(list, pantry)) {
    list = refreshGroceryList(db, user.id);
    await saveDemoDb(db);
  }
  return json({ list, preferences, stores: db.stores, locations: db.locations });
}

export async function PUT(request: Request) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const body = (await request.json()) as {
    arrangement?: GroceryArrangement;
    selectedStoreId?: string | null;
    selectedLocationId?: string | null;
  };
  const db = await loadDemoDb();
  const preferences = db.preferences[user.id] ?? defaultPreferences(user.id);
  db.preferences[user.id] = {
    ...preferences,
    arrangement: body.arrangement ?? preferences.arrangement,
    selectedStoreId: body.selectedStoreId === undefined ? preferences.selectedStoreId : body.selectedStoreId,
    selectedLocationId:
      body.selectedLocationId === undefined ? preferences.selectedLocationId : body.selectedLocationId,
  };
  const plan = currentPlan(db, user.id);
  if (!plan) {
    await saveDemoDb(db);
    return json({ list: null, preferences: db.preferences[user.id] });
  }
  const nextPrefs = db.preferences[user.id];
  const aisle =
    db.aisles.find((row) => row.locationId === nextPrefs.selectedLocationId && row.status === "validated") ??
    null;
  if (nextPrefs.arrangement === "aisle" && !aisle) {
    return error("Store aisle order is available after a store layout is validated.");
  }
  const previous = db.groceryLists.find((list) => list.userId === user.id) ?? null;
  const grocery = buildGroceryList({
    userId: user.id,
    plan,
    recipes: db.recipes,
    preferences: nextPrefs,
    pantry: db.pantry.filter((item) => item.userId === user.id),
    aisleOrder: aisle,
    previous,
  });
  grocery.items = sortGroceryItems(grocery.items, nextPrefs.arrangement);
  grocery.arrangement = nextPrefs.arrangement;
  db.groceryLists = db.groceryLists.filter((list) => list.userId !== user.id);
  db.groceryLists.push(grocery);
  await saveDemoDb(db);
  return json({ list: grocery, preferences: nextPrefs });
}
