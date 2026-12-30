import { forbid, json, requireUser } from "@/lib/api";
import { loadDemoDb, saveDemoDb } from "@/lib/demo/db";
import { canReviewRecipes } from "@/lib/permissions";
import type { RecipeStatus } from "@/lib/types";

export async function GET() {
  const { user, response } = await requireUser();
  if (!user) return response;
  const denied = forbid(user, canReviewRecipes(user));
  if (denied) return denied;
  const db = await loadDemoDb();
  return json({
    recipes: db.recipes.filter((recipe) => recipe.status === "pending" || recipe.status === "changes_requested"),
  });
}

export async function POST(request: Request) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const denied = forbid(user, canReviewRecipes(user));
  if (denied) return denied;
  const body = (await request.json()) as { recipeId?: string; status?: RecipeStatus; reviewNote?: string };
  const db = await loadDemoDb();
  const recipe = db.recipes.find((item) => item.id === body.recipeId);
  if (!recipe) return json({ error: "Recipe not found." }, 404);
  recipe.status = body.status ?? recipe.status;
  recipe.reviewNote = body.reviewNote ?? null;
  await saveDemoDb(db);
  return json({ recipe });
}
