import { error, json, requireUser } from "@/lib/api";
import { currentPlan, defaultPreferences, loadDemoDb, saveDemoDb } from "@/lib/demo/db";
import { buildGroceryList } from "@/lib/grocery";
import { buildPlan } from "@/lib/planner";

export async function GET() {
  const { user, response } = await requireUser();
  if (!user) return response;
  const db = await loadDemoDb();
  const plan = currentPlan(db, user.id);
  const recipes = db.recipes.filter((recipe) => recipe.status === "published" || recipe.authorId === user.id);
  return json({ plan, recipes, history: db.history.filter((item) => item.userId === user.id) });
}

export async function POST() {
  const { user, response } = await requireUser();
  if (!user) return response;
  const db = await loadDemoDb();
  const preferences = db.preferences[user.id] ?? defaultPreferences(user.id);
  const recentIds = db.history.filter((item) => item.userId === user.id).map((item) => item.recipeId);
  const pantryNames = db.pantry.filter((item) => item.userId === user.id).map((item) => item.name);
  const plan = buildPlan(user.id, db.recipes, preferences, recentIds, pantryNames);
  if (plan.meals.length === 0) return error("No recipes matched those preferences.");
  db.plans.push(plan);
  for (const meal of plan.meals) {
    if (!meal.recipeId) continue;
    db.history.push({
      id: `hist_${meal.id}`,
      userId: user.id,
      recipeId: meal.recipeId,
      plannedDate: meal.date,
      createdAt: new Date().toISOString(),
    });
  }
  const aisle =
    db.aisles.find(
      (row) =>
        row.locationId === preferences.selectedLocationId && row.status === "validated",
    ) ?? null;
  const previous = db.groceryLists.find((list) => list.userId === user.id) ?? null;
  const grocery = buildGroceryList({
    userId: user.id,
    plan,
    recipes: db.recipes,
    preferences,
    pantry: db.pantry.filter((item) => item.userId === user.id),
    aisleOrder: aisle,
    previous,
  });
  db.groceryLists = db.groceryLists.filter((list) => list.userId !== user.id);
  db.groceryLists.push(grocery);
  await saveDemoDb(db);
  return json({ plan, grocery });
}
