import { json, requireUser } from "@/lib/api";
import { loadDemoDb } from "@/lib/demo/db";

export async function GET() {
  const { user, response } = await requireUser();
  if (!user) return response;
  const db = await loadDemoDb();
  const recipeMap = new Map(db.recipes.map((recipe) => [recipe.id, recipe]));
  const byDate = new Map<
    string,
    {
      date: string;
      recipeId: string;
      servings: number;
      title: string;
      summary: string;
      imageTone: string;
      planId: string;
      custom: boolean;
      sides: { recipeId: string; title: string }[];
    }
  >();

  const plans = db.plans
    .filter((plan) => plan.userId === user.id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  for (const plan of plans) {
    for (const meal of plan.meals) {
      const customTitle = meal.customTitle?.trim() ?? "";
      const recipe = recipeMap.get(meal.recipeId);
      const sides = customTitle
        ? []
        : (meal.sideRecipeIds ?? [])
            .map((sideId) => recipeMap.get(sideId))
            .filter((side): side is NonNullable<typeof side> => Boolean(side))
            .map((side) => ({ recipeId: side.id, title: side.title }));
      byDate.set(meal.date, {
        date: meal.date,
        recipeId: meal.recipeId,
        servings: meal.servings,
        title: customTitle || recipe?.title || "Meal",
        summary: customTitle ? "Not cooking at home." : (recipe?.summary ?? ""),
        imageTone: customTitle ? "#cbb7a4" : (recipe?.imageTone ?? "#d9b08c"),
        planId: plan.id,
        custom: Boolean(customTitle),
        sides,
      });
    }
  }

  return json({
    meals: [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date)),
  });
}
