import { error, json, requireUser } from "@/lib/api";
import { clampMealServings, currentPlan, loadDemoDb, refreshGroceryList, saveDemoDb } from "@/lib/demo/db";

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const { id } = await context.params;
  const body = (await request.json()) as { servings?: number };
  const servings = Number(body.servings);
  if (!Number.isFinite(servings)) return error("Choose how many servings this recipe should make.");
  const db = await loadDemoDb();
  const plan = currentPlan(db, user.id);
  if (!plan) return error("Create a plan first.", 404);
  const meal = plan.meals.find((item) => item.id === id);
  if (!meal) return error("Meal not found.", 404);
  meal.servings = clampMealServings(servings);
  refreshGroceryList(db, user.id);
  await saveDemoDb(db);
  return json({ plan });
}
