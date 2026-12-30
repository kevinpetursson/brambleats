import { error, json, requireUser } from "@/lib/api";
import { currentPlan, defaultPreferences, loadDemoDb, saveDemoDb } from "@/lib/demo/db";
import { buildGroceryList } from "@/lib/grocery";
import { createId } from "@/lib/ids";
import { mealSideIds, pickSide, replacementForMeal } from "@/lib/planner";
import type { DeclineReason } from "@/lib/types";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const { id } = await context.params;
  const body = (await request.json()) as { reason?: DeclineReason; note?: string };
  const reason = body.reason ?? "other";
  const db = await loadDemoDb();
  const plan = currentPlan(db, user.id);
  if (!plan) return error("Create a plan first.", 404);
  const meal = plan.meals.find((item) => item.id === id);
  if (!meal) return error("Meal not found.", 404);

  db.declines.push({
    id: createId("dec"),
    userId: user.id,
    planId: plan.id,
    mealId: meal.id,
    recipeId: meal.recipeId,
    reason,
    note: body.note ?? "",
    createdAt: new Date().toISOString(),
  });

  const preferences = db.preferences[user.id] ?? defaultPreferences(user.id);
  const recentIds = db.history.filter((item) => item.userId === user.id).map((item) => item.recipeId);
  const pantryNames = db.pantry.filter((item) => item.userId === user.id).map((item) => item.name);
  const replacement = replacementForMeal(db.recipes, preferences, plan, meal.id, recentIds, pantryNames);
  if (!replacement) return error("No replacement recipe is available.");

  meal.previousMeals = [
    ...(meal.previousMeals ?? []),
    { recipeId: meal.recipeId, sideRecipeIds: mealSideIds(meal) },
  ].slice(-8);
  meal.recipeId = replacement.id;
  meal.declined = false;
  meal.leftover = false;
  const usedSides = plan.meals.filter((item) => item.id !== meal.id).flatMap((item) => mealSideIds(item));
  const nextSide = pickSide(db.recipes, preferences, replacement, usedSides);
  meal.sideRecipeIds = nextSide ? [nextSide.id] : mealSideIds(meal);

  db.history.push({
    id: createId("hist"),
    userId: user.id,
    recipeId: replacement.id,
    plannedDate: meal.date,
    createdAt: new Date().toISOString(),
  });

  const aisle =
    db.aisles.find(
      (row) => row.locationId === preferences.selectedLocationId && row.status === "validated",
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
  return json({ plan, grocery, replacement });
}
