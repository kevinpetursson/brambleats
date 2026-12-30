import { MEAL_SERVINGS_MAX, type UnitSystem } from "@/lib/types";

export function parseRecipeServings(value: string | null | undefined) {
  if (!value) return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return null;
  const rounded = Math.round(parsed);
  if (rounded < 1 || rounded > MEAL_SERVINGS_MAX) return null;
  return rounded;
}

export function recipeHref(recipeId: string, servings?: number | null) {
  return servings ? `/recipes/${recipeId}?servings=${servings}` : `/recipes/${recipeId}`;
}

export function printRecipeHref(recipeId: string, servings?: number | null, units?: UnitSystem | null) {
  const params = new URLSearchParams();
  if (servings) params.set("servings", String(servings));
  if (units) params.set("units", units);
  const query = params.toString();
  return query ? `/print/recipe/${recipeId}?${query}` : `/print/recipe/${recipeId}`;
}

export function scaledQuantity(quantity: number, recipeServings: number, targetServings: number) {
  return quantity * (targetServings / Math.max(1, recipeServings));
}

export function formatIngredientQuantity(quantity: number) {
  const rounded = Math.round(quantity * 100) / 100;
  if (Math.abs(rounded - Math.round(rounded)) < 0.001) return String(Math.round(rounded));
  return String(rounded);
}
