import { error, json, requireUser } from "@/lib/api";
import { currentPlan, loadDemoDb, refreshGroceryList, saveDemoDb } from "@/lib/demo/db";
import { createId } from "@/lib/ids";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const { id } = await context.params;
  const db = await loadDemoDb();
  const plan = currentPlan(db, user.id);
  if (!plan) return error("Create a plan first.", 404);
  const meal = plan.meals.find((item) => item.id === id);
  if (!meal) return error("Meal not found.", 404);
  const previous = meal.previousMeals?.at(-1);
  if (!previous) return error("There is no earlier main dish to go back to.");

  meal.previousMeals = meal.previousMeals.slice(0, -1);
  meal.recipeId = previous.recipeId;
  meal.sideRecipeIds = [...previous.sideRecipeIds];
  meal.declined = false;
  meal.leftover = false;

  db.history.push({
    id: createId("hist"),
    userId: user.id,
    recipeId: meal.recipeId,
    plannedDate: meal.date,
    createdAt: new Date().toISOString(),
  });

  refreshGroceryList(db, user.id);
  await saveDemoDb(db);
  return json({ plan });
}
