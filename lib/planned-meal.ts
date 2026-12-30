import { mealSideIds } from "@/lib/planner";
import { MEAL_CUSTOM_TITLE_MAX, type PlannedMeal, type PreviousMeal, type Recipe } from "@/lib/types";

export function isCustomMeal(meal: Pick<PlannedMeal, "customTitle">) {
  return Boolean(meal.customTitle?.trim());
}

export function snapshotMeal(meal: PlannedMeal): PreviousMeal {
  return {
    recipeId: meal.recipeId,
    sideRecipeIds: mealSideIds(meal),
    customTitle: meal.customTitle ?? null,
  };
}

export function rememberMeal(meal: PlannedMeal) {
  meal.previousMeals = [...(meal.previousMeals ?? []), snapshotMeal(meal)].slice(-8);
}

export function restoreMeal(meal: PlannedMeal, previous: PreviousMeal) {
  meal.recipeId = previous.recipeId;
  meal.sideRecipeIds = [...previous.sideRecipeIds];
  meal.customTitle = previous.customTitle ?? null;
  meal.declined = false;
  meal.leftover = false;
}

export function previousMealLabel(previous: PreviousMeal, recipes: Map<string, Recipe> | Recipe[]) {
  const custom = previous.customTitle?.trim();
  if (custom) return custom;
  const list = Array.isArray(recipes) ? recipes : [...recipes.values()];
  return list.find((recipe) => recipe.id === previous.recipeId)?.title ?? "the earlier meal";
}

export function cleanCustomTitle(value: string) {
  return value.replace(/\s+/g, " ").trim().slice(0, MEAL_CUSTOM_TITLE_MAX);
}
