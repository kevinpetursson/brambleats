import { error, json, requireUser } from "@/lib/api";
import { loadDemoDb } from "@/lib/demo/db";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const { id } = await context.params;
  const db = await loadDemoDb();
  const recipe = db.recipes.find((item) => item.id === id);
  if (!recipe) return error("Recipe not found.", 404);
  if (recipe.status !== "published" && recipe.authorId !== user.id && user.level === "member") {
    return error("Recipe not found.", 404);
  }
  const ratings = db.ratings.filter((item) => item.recipeId === id);
  const comments = db.comments.filter((item) => item.recipeId === id && (!item.hidden || user.level !== "member"));
  const average =
    ratings.length === 0 ? null : ratings.reduce((sum, item) => sum + item.stars, 0) / ratings.length;
  return json({ recipe, ratings, comments, average, myRating: ratings.find((item) => item.userId === user.id) ?? null });
}
