import { error, json, requireUser } from "@/lib/api";
import { currentPlan, defaultPreferences, loadDemoDb, refreshGroceryList, saveDemoDb } from "@/lib/demo/db";
import { mealSideIds, pickSide, recipeCourse } from "@/lib/planner";
import { MEAL_SIDES_MAX } from "@/lib/types";

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const { id } = await context.params;
  const body = (await request.json()) as {
    addSideRecipeId?: string;
    replaceSideRecipeId?: string;
    withSideRecipeId?: string;
    removeSideRecipeId?: string;
    shuffleSideRecipeId?: string;
    suggestAdd?: boolean;
    clear?: boolean;
  };
  const db = await loadDemoDb();
  const plan = currentPlan(db, user.id);
  if (!plan) return error("Create a plan first.", 404);
  const meal = plan.meals.find((item) => item.id === id);
  if (!meal) return error("Meal not found.", 404);
  const preferences = db.preferences[user.id] ?? defaultPreferences(user.id);
  if (meal.customTitle) return error("This night is not a home-cooked dinner.");
  const main = db.recipes.find((recipe) => recipe.id === meal.recipeId);
  if (!main) return error("Recipe not found.", 404);

  const current = mealSideIds(meal);
  const weekUsed = plan.meals
    .filter((item) => item.id !== meal.id)
    .flatMap((item) => mealSideIds(item));

  function requireSide(sideRecipeId: string | undefined) {
    const side = db.recipes.find((recipe) => recipe.id === sideRecipeId);
    if (!side || recipeCourse(side) !== "side") return null;
    return side;
  }

  if (body.clear) {
    meal.sideRecipeIds = [];
  } else if (body.addSideRecipeId) {
    const side = requireSide(body.addSideRecipeId);
    if (!side) return error("Choose a side dish.");
    if (current.includes(side.id)) return error("That side is already on this meal.");
    if (current.length >= MEAL_SIDES_MAX) return error(`A meal can have up to ${MEAL_SIDES_MAX} sides.`);
    meal.sideRecipeIds = [...current, side.id];
  } else if (body.replaceSideRecipeId) {
    const side = requireSide(body.withSideRecipeId);
    if (!side) return error("Choose a side dish.");
    if (!current.includes(body.replaceSideRecipeId)) return error("That side is not on this meal.");
    if (current.includes(side.id) && side.id !== body.replaceSideRecipeId) {
      return error("That side is already on this meal.");
    }
    meal.sideRecipeIds = current.map((sideId) => (sideId === body.replaceSideRecipeId ? side.id : sideId));
  } else if (body.removeSideRecipeId) {
    if (!current.includes(body.removeSideRecipeId)) return error("That side is not on this meal.");
    meal.sideRecipeIds = current.filter((sideId) => sideId !== body.removeSideRecipeId);
  } else if (body.shuffleSideRecipeId) {
    if (!current.includes(body.shuffleSideRecipeId)) return error("That side is not on this meal.");
    const next = pickSide(db.recipes, preferences, main, [...weekUsed, ...current], current);
    if (!next) return error("No other side is available.");
    meal.sideRecipeIds = current.map((sideId) => (sideId === body.shuffleSideRecipeId ? next.id : sideId));
  } else if (body.suggestAdd) {
    if (current.length >= MEAL_SIDES_MAX) return error(`A meal can have up to ${MEAL_SIDES_MAX} sides.`);
    const next = pickSide(db.recipes, preferences, main, [...weekUsed, ...current], current);
    if (!next) return error("No other side is available.");
    meal.sideRecipeIds = [...current, next.id];
  } else {
    return error("Choose a side dish.");
  }

  refreshGroceryList(db, user.id);
  await saveDemoDb(db);
  return json({ plan });
}
