import { error, json, requireUser } from "@/lib/api";
import { loadDemoDb } from "@/lib/demo/db";
import { canEditRecipePairings, canRemovePairing, pairingMains, pairingSides } from "@/lib/pairings";
import { canSuggestPairings } from "@/lib/permissions";
import { recipeCourse } from "@/lib/planner";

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
  const pairings = (db.pairings ?? []).filter((item) => item.recipeId === id);
  const pairedSides = pairingSides(db.recipes, recipe.pairedSideIds ?? []);
  const pairedMains = recipeCourse(recipe) === "side" ? pairingMains(db.recipes, db.pairings ?? [], recipe.id) : [];
  const visibleRecipes = db.recipes.filter(
    (item) => item.status === "published" || item.authorId === user.id || user.level !== "member",
  );
  return json({
    recipe,
    ratings,
    comments,
    average,
    myRating: ratings.find((item) => item.userId === user.id) ?? null,
    pairedSides,
    pairedMains,
    pairings: pairings.map((item) => ({
      ...item,
      canRemove: canRemovePairing(user, recipe, item),
    })),
    canSuggestPairing: canSuggestPairings(user) && canEditRecipePairings(user, recipe),
    sideChoices: visibleRecipes.filter((item) => recipeCourse(item) === "side" && item.status === "published"),
  });
}
