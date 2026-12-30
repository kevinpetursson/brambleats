import { error, json, requireUser } from "@/lib/api";
import { currentPlan, loadDemoDb, refreshGroceryList, saveDemoDb } from "@/lib/demo/db";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const { id } = await context.params;
  const body = (await request.json()) as { targetMealId?: string };
  if (!body.targetMealId) return error("Choose a day to move this meal to.");
  const db = await loadDemoDb();
  const plan = currentPlan(db, user.id);
  if (!plan) return error("Create a plan first.", 404);
  const meal = plan.meals.find((item) => item.id === id);
  const target = plan.meals.find((item) => item.id === body.targetMealId);
  if (!meal || !target) return error("Meal not found.", 404);
  if (meal.id === target.id) return json({ plan });

  const mealRecipe = meal.recipeId;
  const mealSides = [...(meal.sideRecipeIds ?? [])];
  const mealPrevious = [...(meal.previousMeals ?? [])];
  const mealCustom = meal.customTitle ?? null;
  meal.recipeId = target.recipeId;
  meal.sideRecipeIds = [...(target.sideRecipeIds ?? [])];
  meal.previousMeals = [...(target.previousMeals ?? [])];
  meal.customTitle = target.customTitle ?? null;
  target.recipeId = mealRecipe;
  target.sideRecipeIds = mealSides;
  target.previousMeals = mealPrevious;
  target.customTitle = mealCustom;
  meal.leftover = false;
  target.leftover = false;

  for (const item of db.history.filter((entry) => entry.userId === user.id)) {
    if (item.plannedDate === meal.date && item.recipeId === mealRecipe) {
      item.plannedDate = target.date;
    } else if (item.plannedDate === target.date && item.recipeId === meal.recipeId) {
      item.plannedDate = meal.date;
    }
  }

  refreshGroceryList(db, user.id);
  await saveDemoDb(db);
  return json({ plan });
}
