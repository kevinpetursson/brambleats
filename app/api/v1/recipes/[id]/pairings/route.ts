import { error, json, requireUser } from "@/lib/api";
import { loadDemoDb, saveDemoDb } from "@/lib/demo/db";
import { addPairing, canEditRecipePairings, canRemovePairing, pairingSides } from "@/lib/pairings";
import { canSuggestPairings } from "@/lib/permissions";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { user, response } = await requireUser();
  if (!user) return response;
  if (!canSuggestPairings(user)) return error("Sign in to suggest a side.", 403);
  const { id } = await context.params;
  const body = (await request.json()) as { sideRecipeId?: string };
  const db = await loadDemoDb();
  const recipe = db.recipes.find((item) => item.id === id);
  if (!recipe) return error("Recipe not found.", 404);
  if (recipe.status !== "published" && recipe.authorId !== user.id && user.level === "member") {
    return error("Recipe not found.", 404);
  }
  if (!canEditRecipePairings(user, recipe)) return error("Sides can be linked to a main dish.");
  const side = db.recipes.find((item) => item.id === body.sideRecipeId);
  if (!side) return error("Choose a side dish.");
  db.pairings ??= [];
  const result = addPairing(db.pairings, db.recipes, recipe, side, user.id);
  if (result.error) return error(result.error);
  await saveDemoDb(db);
  return json({
    recipe,
    pairing: result.pairing,
    pairedSides: pairingSides(db.recipes, recipe.pairedSideIds),
  });
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const { id } = await context.params;
  const body = (await request.json()) as { sideRecipeId?: string };
  const db = await loadDemoDb();
  const recipe = db.recipes.find((item) => item.id === id);
  if (!recipe) return error("Recipe not found.", 404);
  db.pairings ??= [];
  const pairing = db.pairings.find((item) => item.recipeId === id && item.sideRecipeId === body.sideRecipeId);
  if (!pairing) return error("That side is not linked to this recipe.");
  if (!canRemovePairing(user, recipe, pairing)) return error("You can remove a side you suggested.", 403);
  db.pairings = db.pairings.filter((item) => item.id !== pairing.id);
  recipe.pairedSideIds = (recipe.pairedSideIds ?? []).filter((sideId) => sideId !== pairing.sideRecipeId);
  await saveDemoDb(db);
  return json({
    recipe,
    pairedSides: pairingSides(db.recipes, recipe.pairedSideIds),
  });
}
