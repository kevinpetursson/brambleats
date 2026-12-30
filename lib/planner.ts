import { addDays, createId, todayIso } from "@/lib/ids";
import { mealDriverNames, pantryNameMatches } from "@/lib/pantry";
import type { MealPlan, PlannedMeal, Preferences, Recipe } from "@/lib/types";

function recipeText(recipe: Recipe) {
  return `${recipe.title} ${recipe.summary} ${recipe.tags.join(" ")} ${recipe.ingredients
    .map((item) => item.name)
    .join(" ")}`.toLowerCase();
}

export function recipeAllowed(recipe: Recipe, preferences: Preferences) {
  if (recipe.status !== "published") return false;
  const text = recipeText(recipe);
  if (preferences.dislikes.some((item) => item && text.includes(item.toLowerCase()))) {
    return false;
  }
  for (const restriction of preferences.restrictions) {
    if (restriction === "vegetarian" && !recipe.tags.includes("vegetarian") && !recipe.tags.includes("vegan")) {
      if (recipe.ingredients.some((item) => item.category === "meat")) return false;
    }
    if (restriction === "vegan") {
      if (!recipe.tags.includes("vegan") && recipe.ingredients.some((item) => item.category === "meat" || item.category === "dairy")) {
        return false;
      }
    }
    if (restriction === "no pork" && text.includes("pork")) return false;
    if (restriction === "no beef" && text.includes("beef")) return false;
    if (restriction === "no seafood" && (text.includes("salmon") || text.includes("shrimp") || recipe.tags.includes("seafood"))) {
      return false;
    }
    if (restriction === "dairy-free" && recipe.ingredients.some((item) => item.category === "dairy")) {
      return false;
    }
    if (
      restriction === "gluten-free" &&
      (text.includes("pasta") ||
        text.includes("bread") ||
        text.includes("bun") ||
        text.includes("tortilla") ||
        text.includes("noodle") ||
        text.includes("couscous") ||
        text.includes("roll"))
    ) {
      return false;
    }
  }
  return true;
}

function recipeUsesPantryItem(recipe: Recipe, pantryName: string) {
  return (
    recipe.ingredients.some((item) => pantryNameMatches(item.name, pantryName)) ||
    recipeText(recipe).includes(pantryName.toLowerCase())
  );
}

function scoreRecipe(recipe: Recipe, preferences: Preferences, recentIds: string[], pantryNames: string[] = []) {
  let score = 1;
  const text = recipeText(recipe);
  for (const like of preferences.likes) {
    if (like && text.includes(like.toLowerCase())) score += 3;
  }
  for (const pantryName of mealDriverNames(pantryNames)) {
    if (recipeUsesPantryItem(recipe, pantryName)) score += 8;
  }
  if (recentIds.includes(recipe.id)) score -= 2;
  return score;
}

export function recipeCourse(recipe: Recipe) {
  return recipe.course ?? "main";
}

export function pickRecipes(
  recipes: Recipe[],
  preferences: Preferences,
  count: number,
  excludeIds: string[] = [],
  recentIds: string[] = [],
  course: Recipe["course"] = "main",
  pantryNames: string[] = [],
) {
  const pool = recipes
    .filter(
      (recipe) =>
        recipeCourse(recipe) === course && recipeAllowed(recipe, preferences) && !excludeIds.includes(recipe.id),
    )
    .sort(
      (a, b) =>
        scoreRecipe(b, preferences, recentIds, pantryNames) - scoreRecipe(a, preferences, recentIds, pantryNames),
    );

  const chosen: Recipe[] = [];
  for (const recipe of pool) {
    if (chosen.length >= count) break;
    chosen.push(recipe);
  }
  while (chosen.length < count && pool.length > 0) {
    chosen.push(pool[chosen.length % pool.length]);
  }
  return chosen;
}

function ensurePantryMeals(chosen: Recipe[], pool: Recipe[], pantryNames: string[]) {
  const next = [...chosen];
  for (const pantryName of mealDriverNames(pantryNames)) {
    if (next.some((recipe) => recipeUsesPantryItem(recipe, pantryName))) continue;
    const candidate = pool.find(
      (recipe) => recipeUsesPantryItem(recipe, pantryName) && !next.some((picked) => picked.id === recipe.id),
    );
    if (!candidate) continue;
    const replaceAt = [...next]
      .map((recipe, index) => ({ recipe, index }))
      .reverse()
      .find(({ recipe }) => !mealDriverNames(pantryNames).some((name) => recipeUsesPantryItem(recipe, name)));
    if (replaceAt) next[replaceAt.index] = candidate;
    else if (next.length > 0) next[next.length - 1] = candidate;
  }
  return next;
}

export function buildPlan(
  userId: string,
  recipes: Recipe[],
  preferences: Preferences,
  recentIds: string[] = [],
  pantryNames: string[] = [],
): MealPlan {
  const days = Math.min(31, Math.max(1, preferences.planDays));
  const pool = recipes.filter((recipe) => recipeCourse(recipe) === "main" && recipeAllowed(recipe, preferences));
  const remaining = [...pool];
  const pickedBase: Recipe[] = [];
  while (pickedBase.length < days && remaining.length > 0) {
    const next = weightedRecipe(remaining, preferences, recentIds, pantryNames);
    if (!next) break;
    pickedBase.push(next);
    remaining.splice(
      remaining.findIndex((recipe) => recipe.id === next.id),
      1,
    );
  }
  while (pickedBase.length < days && pool.length > 0) {
    pickedBase.push(pool[pickedBase.length % pool.length]);
  }
  const ranked = [...pool].sort(
    (a, b) =>
      scoreRecipe(b, preferences, recentIds, pantryNames) - scoreRecipe(a, preferences, recentIds, pantryNames),
  );
  const picked = ensurePantryMeals(pickedBase, ranked, pantryNames);
  const planId = createId("plan");
  const startDate = todayIso();
  const meals: PlannedMeal[] = [];
  const servings = Math.max(1, preferences.householdSize);

  const usedSides: string[] = [];
  for (let dayIndex = 0; dayIndex < days; dayIndex += 1) {
    const recipe = picked[dayIndex] ?? picked[0];
    const side = pickSide(recipes, preferences, recipe, usedSides);
    if (side) usedSides.push(side.id);
    meals.push({
      id: createId("meal"),
      planId,
      dayIndex,
      date: addDays(startDate, dayIndex),
      recipeId: recipe.id,
      sideRecipeIds: side ? [side.id] : [],
      previousMeals: [],
      slot: "dinner",
      leftover: false,
      servings,
      declined: false,
      customTitle: null,
    });
  }

  return {
    id: planId,
    userId,
    startDate,
    days,
    meals,
    createdAt: new Date().toISOString(),
  };
}

function allowedMains(recipes: Recipe[], preferences: Preferences, excludeIds: string[]) {
  return recipes.filter(
    (recipe) =>
      recipeCourse(recipe) === "main" && recipeAllowed(recipe, preferences) && !excludeIds.includes(recipe.id),
  );
}

function weightedRecipe(
  pool: Recipe[],
  preferences: Preferences,
  recentIds: string[],
  pantryNames: string[],
) {
  if (pool.length === 0) return null;
  const weights = pool.map((recipe) => Math.max(1, scoreRecipe(recipe, preferences, recentIds, pantryNames)));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let roll = Math.random() * total;
  for (let index = 0; index < pool.length; index += 1) {
    roll -= weights[index];
    if (roll <= 0) return pool[index];
  }
  return pool[pool.length - 1];
}

export function replacementForMeal(
  recipes: Recipe[],
  preferences: Preferences,
  plan: MealPlan,
  mealId: string,
  recentIds: string[],
  pantryNames: string[] = [],
) {
  const meal = plan.meals.find((item) => item.id === mealId);
  const used = plan.meals.filter((item) => !item.declined).map((item) => item.recipeId);
  const previousIds = meal?.previousMeals?.map((item) => item.recipeId) ?? [];
  const exclude = [...new Set([...used, ...previousIds, meal?.recipeId].filter(Boolean))] as string[];
  const preferred = weightedRecipe(allowedMains(recipes, preferences, exclude), preferences, recentIds, pantryNames);
  if (preferred) return preferred;
  return weightedRecipe(
    allowedMains(recipes, preferences, meal ? [meal.recipeId] : used),
    preferences,
    recentIds,
    pantryNames,
  );
}

const SIDE_STAPLES = new Set([
  "olive oil",
  "butter",
  "garlic",
  "lemon",
  "salt",
  "honey",
  "yogurt",
  "pepper",
]);

export function mealSideIds(meal: { sideRecipeIds?: string[]; sideRecipeId?: string | null }) {
  if (Array.isArray(meal.sideRecipeIds)) return [...new Set(meal.sideRecipeIds.filter(Boolean))];
  return meal.sideRecipeId ? [meal.sideRecipeId] : [];
}

export function pickSide(
  recipes: Recipe[],
  preferences: Preferences,
  main: Recipe,
  usedIds: string[] = [],
  excludeIds: string[] = [],
) {
  const mainText = `${main.title} ${main.summary} ${main.tags.join(" ")} ${main.ingredients
    .map((item) => item.name)
    .join(" ")}`.toLowerCase();
  const allowed = recipes.filter(
    (recipe) =>
      recipeCourse(recipe) === "side" && recipeAllowed(recipe, preferences) && !excludeIds.includes(recipe.id),
  );
  const complementary = allowed.filter(
    (recipe) =>
      !recipe.ingredients.some(
        (item) => !SIDE_STAPLES.has(item.name.toLowerCase()) && mainText.includes(item.name.toLowerCase()),
      ),
  );
  const paired = allowed.filter((recipe) => (main.pairedSideIds ?? []).includes(recipe.id));
  const preferred = paired.length > 0 ? paired : complementary.length > 0 ? complementary : allowed;
  const pool = preferred.sort((a, b) => scoreSide(b, main, usedIds) - scoreSide(a, main, usedIds));
  return pool[0] ?? null;
}

function scoreSide(side: Recipe, main: Recipe, usedIds: string[]) {
  let score = 1;
  const mainTags = main.tags.join(" ").toLowerCase();
  if (side.tags.includes("starch") && /(curry|stir|chili|soup|taco)/.test(mainTags + main.title.toLowerCase())) {
    score += 3;
  }
  if (side.tags.includes("salad") && /(pasta|sheet pan|burger|chicken|salmon)/.test(mainTags + main.title.toLowerCase())) {
    score += 3;
  }
  if (side.tags.includes("bread") && /(soup|chili|pasta)/.test(mainTags + main.title.toLowerCase())) score += 2;
  if ((main.pairedSideIds ?? []).includes(side.id)) score += 6;
  if (usedIds.includes(side.id)) score -= 4;
  if (usedIds.at(-1) === side.id) score -= 3;
  return score;
}
