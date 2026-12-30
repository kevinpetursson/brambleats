import { error, json, requireUser } from "@/lib/api";
import { currentPlan, defaultPreferences, loadDemoDb, refreshGroceryList, saveDemoDb } from "@/lib/demo/db";
import { createId } from "@/lib/ids";
import { cleanCustomTitle, isCustomMeal, rememberMeal } from "@/lib/planned-meal";
import { mealSideIds, pickSide, recipeCourse } from "@/lib/planner";

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const { id } = await context.params;
  const body = (await request.json()) as { recipeId?: string; customTitle?: string | null };
  const db = await loadDemoDb();
  const plan = currentPlan(db, user.id);
  if (!plan) return error("Create a plan first.", 404);
  const meal = plan.meals.find((item) => item.id === id);
  if (!meal) return error("Meal not found.", 404);

  if (typeof body.customTitle === "string") {
    const customTitle = cleanCustomTitle(body.customTitle);
    if (!customTitle) return error("Add a few words for that night.");
    if (meal.customTitle === customTitle) return json({ plan });
    rememberMeal(meal);
    meal.customTitle = customTitle;
    meal.recipeId = "";
    meal.sideRecipeIds = [];
    meal.declined = false;
    meal.leftover = false;
    refreshGroceryList(db, user.id);
    await saveDemoDb(db);
    return json({ plan });
  }

  if (!body.recipeId) return error("Choose a recipe or add a note for that night.");
  const recipe = db.recipes.find((item) => item.id === body.recipeId);
  if (!recipe || (recipe.status !== "published" && recipe.authorId !== user.id)) {
    return error("That recipe is not available.");
  }
  if (recipeCourse(recipe) !== "main") return error("Pick a dinner recipe for that night.");
  if (!isCustomMeal(meal) && meal.recipeId === recipe.id) return json({ plan });

  rememberMeal(meal);
  meal.recipeId = recipe.id;
  meal.customTitle = null;
  meal.declined = false;
  meal.leftover = false;
  const preferences = db.preferences[user.id] ?? defaultPreferences(user.id);
  const usedSides = plan.meals.filter((item) => item.id !== meal.id).flatMap((item) => mealSideIds(item));
  const nextSide = recipeCourse(recipe) === "main" ? pickSide(db.recipes, preferences, recipe, usedSides) : null;
  meal.sideRecipeIds = nextSide ? [nextSide.id] : [];

  db.history.push({
    id: createId("hist"),
    userId: user.id,
    recipeId: recipe.id,
    plannedDate: meal.date,
    createdAt: new Date().toISOString(),
  });

  refreshGroceryList(db, user.id);
  await saveDemoDb(db);
  return json({ plan });
}
