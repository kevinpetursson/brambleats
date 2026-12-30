import { createId } from "@/lib/ids";
import { recipeCourse } from "@/lib/planner";
import { RECIPE_PAIRINGS_MAX, type Profile, type Recipe, type RecipePairing } from "@/lib/types";

export const PAIRING_SYSTEM_USER = "system";

export function uniqueSideIds(ids: string[] | undefined) {
  return [...new Set((ids ?? []).map((id) => id.trim()).filter(Boolean))].slice(0, RECIPE_PAIRINGS_MAX);
}

export function canEditRecipePairings(user: Profile, recipe: Recipe) {
  if (recipe.status === "published") return recipeCourse(recipe) === "main";
  return recipe.authorId === user.id && recipeCourse(recipe) === "main";
}

export function canRemovePairing(user: Profile, recipe: Recipe, pairing: RecipePairing) {
  if (recipe.authorId === user.id) return true;
  return pairing.userId === user.id && pairing.userId !== PAIRING_SYSTEM_USER;
}

export function pairingSides(recipes: Recipe[], ids: string[]) {
  const map = new Map(recipes.map((recipe) => [recipe.id, recipe]));
  return uniqueSideIds(ids)
    .map((id) => map.get(id))
    .filter((recipe): recipe is Recipe => Boolean(recipe && recipeCourse(recipe) === "side"));
}

export function pairingMains(recipes: Recipe[], pairings: RecipePairing[], sideId: string) {
  const mainIds = [...new Set(pairings.filter((item) => item.sideRecipeId === sideId).map((item) => item.recipeId))];
  const map = new Map(recipes.map((recipe) => [recipe.id, recipe]));
  return mainIds
    .map((id) => map.get(id))
    .filter((recipe): recipe is Recipe => Boolean(recipe && recipeCourse(recipe) === "main" && recipe.status === "published"));
}

export function syncRecipePairings(recipes: Recipe[], pairings: RecipePairing[]) {
  const byRecipe = new Map<string, string[]>();
  for (const pairing of pairings) {
    const current = byRecipe.get(pairing.recipeId) ?? [];
    if (!current.includes(pairing.sideRecipeId)) current.push(pairing.sideRecipeId);
    byRecipe.set(pairing.recipeId, current);
  }
  for (const recipe of recipes) {
    recipe.pairedSideIds = uniqueSideIds(byRecipe.get(recipe.id) ?? recipe.pairedSideIds);
  }
}

export function addPairing(
  pairings: RecipePairing[],
  recipes: Recipe[],
  recipe: Recipe,
  side: Recipe,
  userId: string,
) {
  if (recipeCourse(recipe) !== "main") return { error: "Only a main dish can list sides it pairs with." };
  if (recipeCourse(side) !== "side" || side.status !== "published") return { error: "Choose a published side dish." };
  if (recipe.id === side.id) return { error: "A recipe cannot pair with itself." };
  if (pairings.some((item) => item.recipeId === recipe.id && item.sideRecipeId === side.id)) {
    return { error: "That side is already listed." };
  }
  const current = pairings.filter((item) => item.recipeId === recipe.id);
  if (current.length >= RECIPE_PAIRINGS_MAX) {
    return { error: `A recipe can list up to ${RECIPE_PAIRINGS_MAX} sides.` };
  }
  const pairing: RecipePairing = {
    id: createId("pair"),
    recipeId: recipe.id,
    sideRecipeId: side.id,
    userId,
    createdAt: new Date().toISOString(),
  };
  pairings.push(pairing);
  syncRecipePairings(recipes, pairings);
  return { pairing };
}

export function seedPairingsFromRecipes(recipes: Recipe[]): RecipePairing[] {
  return recipes.flatMap((recipe) =>
    uniqueSideIds(recipe.pairedSideIds).map((sideRecipeId) => ({
      id: `pair_${recipe.id}_${sideRecipeId}`,
      recipeId: recipe.id,
      sideRecipeId,
      userId: PAIRING_SYSTEM_USER,
      createdAt: recipe.createdAt,
    })),
  );
}
