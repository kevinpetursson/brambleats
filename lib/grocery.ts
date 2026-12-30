import { createId } from "@/lib/ids";
import { pantryHasItem } from "@/lib/pantry";
import { GROCERY_CATEGORIES } from "@/lib/seed/catalog";
import type {
  AisleOrder,
  GroceryArrangement,
  GroceryItem,
  GroceryList,
  MealPlan,
  PantryItem,
  Preferences,
  Recipe,
} from "@/lib/types";
import { convertQuantity, formatGroceryMeasure, normalizeName } from "@/lib/units";

type Combined = {
  name: string;
  quantity: number;
  unit: string;
  category: GroceryItem["category"];
  packageSize: number;
  packageUnit: string;
  packageLabel: string;
  recipeTitles: string[];
};

export function packageCount(needed: number, packageSize: number | null) {
  if (packageSize && packageSize > 0) return Math.max(1, Math.ceil(needed / packageSize));
  return 1;
}

export function formatGroceryDisplay(
  packages: number,
  packageLabel: string,
  custom = false,
  name = "",
  packageSize?: number,
  packageUnit?: string,
) {
  return formatGroceryMeasure({
    packages,
    name,
    packageLabel,
    packageSize,
    packageUnit,
    custom,
  });
}

export function formatGroceryItem(item: GroceryItem, packages = item.packages) {
  return formatGroceryDisplay(
    packages,
    item.packageLabel,
    Boolean(item.custom),
    item.name,
    item.packageSize,
    item.packageUnit,
  );
}

export function applyGroceryPackages(item: GroceryItem, packages: number, manual: boolean) {
  const nextPackages = Math.max(1, Math.round(packages));
  item.packages = nextPackages;
  item.manualPackages = manual ? nextPackages : null;
  item.displayQuantity = formatGroceryItem(item, nextPackages);
  item.recipeNeedChanged = false;
}

function previousByName(previous: GroceryList | null | undefined) {
  return new Map((previous?.items ?? []).map((item) => [normalizeName(item.name), item]));
}

export function buildGroceryList(options: {
  userId: string;
  plan: MealPlan;
  recipes: Recipe[];
  preferences: Preferences;
  pantry: PantryItem[];
  aisleOrder: AisleOrder | null;
  previous?: GroceryList | null;
}): GroceryList {
  const recipeMap = new Map(options.recipes.map((recipe) => [recipe.id, recipe]));
  const combined = new Map<string, Combined>();
  const defaultServings = Math.max(1, options.preferences.householdSize);
  const pantryNames = options.pantry.map((item) => item.name);
  const previousItems = previousByName(options.previous);

  for (const meal of options.plan.meals) {
    if (meal.declined || meal.customTitle) continue;
    const recipe = recipeMap.get(meal.recipeId);
    if (!recipe) continue;
    const servings = meal.servings > 0 ? meal.servings : defaultServings;
    addRecipeIngredients(combined, recipe, servings);
    for (const sideId of meal.sideRecipeIds ?? []) {
      const side = recipeMap.get(sideId);
      if (side) addRecipeIngredients(combined, side, servings);
    }
  }

  const items: GroceryItem[] = [];
  for (const entry of combined.values()) {
    const convertedPackage =
      entry.packageUnit === entry.unit
        ? entry.packageSize
        : convertQuantity(entry.packageSize, entry.packageUnit, entry.unit);
    const computedPackages = packageCount(entry.quantity, convertedPackage);
    const previous = previousItems.get(normalizeName(entry.name));
    const haveAtHome = pantryHasItem(pantryNames, entry.name);
    const buyAnyway = haveAtHome ? Boolean(previous?.buyAnyway) : false;
    const manualPackages = previous?.manualPackages ?? null;
    const packages = manualPackages ?? computedPackages;
    const checked =
      haveAtHome && !buyAnyway
        ? true
        : previous?.haveAtHome && !haveAtHome && !previous.buyAnyway
          ? false
          : Boolean(previous?.checked);
    const aisle =
      options.aisleOrder?.aisles.find((row) => row.category === entry.category)?.aisle ??
      GROCERY_CATEGORIES.find((row) => row.id === entry.category)?.label ??
      "Other";

    items.push({
      id: previous?.id ?? createId("gitem"),
      name: entry.name,
      quantity: entry.quantity,
      unit: entry.unit,
      displayQuantity: formatGroceryDisplay(
        packages,
        entry.packageLabel,
        false,
        entry.name,
        entry.packageSize,
        entry.packageUnit,
      ),
      category: entry.category,
      aisle,
      recipeTitles: entry.recipeTitles,
      checked,
      pantryNote: haveAtHome ? (buyAnyway ? "Marked at home, buying anyway" : "Already at home") : null,
      packages,
      computedPackages,
      manualPackages,
      packageLabel: entry.packageLabel,
      packageSize: entry.packageSize,
      packageUnit: entry.packageUnit,
      haveAtHome,
      buyAnyway,
      recipeNeedChanged: Boolean(
        manualPackages &&
          ((previous?.recipeNeedChanged && previous.computedPackages === computedPackages) ||
            (previous?.computedPackages != null && previous.computedPackages !== computedPackages)),
      ),
    });
  }

  const extras = (options.previous?.items ?? [])
    .filter((item) => item.custom)
    .map((item) => {
      const packages = item.manualPackages ?? item.packages ?? item.quantity ?? 1;
      return {
        ...item,
        packages,
        computedPackages: item.computedPackages ?? 1,
        manualPackages: item.manualPackages ?? null,
        packageLabel: item.packageLabel ?? item.name,
        packageSize: item.packageSize ?? 1,
        packageUnit: item.packageUnit ?? "each",
        haveAtHome: false,
        buyAnyway: false,
        recipeNeedChanged: false,
        displayQuantity: formatGroceryDisplay(packages, item.packageLabel ?? item.name, true, item.name),
        aisle:
          options.aisleOrder?.aisles.find((row) => row.category === item.category)?.aisle ??
          GROCERY_CATEGORIES.find((row) => row.id === item.category)?.label ??
          item.aisle,
      };
    });
  return {
    id: options.previous?.id ?? createId("glist"),
    userId: options.userId,
    planId: options.plan.id,
    arrangement: options.preferences.arrangement,
    items: sortGroceryItems([...items, ...extras], options.preferences.arrangement),
    updatedAt: new Date().toISOString(),
  };
}

function addRecipeIngredients(combined: Map<string, Combined>, recipe: Recipe, servings: number) {
  const scale = servings / Math.max(1, recipe.servings);
  for (const ingredient of recipe.ingredients) {
    const key = `${normalizeName(ingredient.name)}|${ingredient.unit}`;
    const existing = combined.get(key);
    if (existing) {
      existing.quantity += ingredient.quantity * scale;
      if (!existing.recipeTitles.includes(recipe.title)) existing.recipeTitles.push(recipe.title);
    } else {
      combined.set(key, {
        name: ingredient.name,
        quantity: ingredient.quantity * scale,
        unit: ingredient.unit,
        category: ingredient.category,
        packageSize: ingredient.packageSize,
        packageUnit: ingredient.packageUnit,
        packageLabel: ingredient.packageLabel,
        recipeTitles: [recipe.title],
      });
    }
  }
}

export function sortGroceryItems(items: GroceryItem[], arrangement: GroceryArrangement) {
  const copy = [...items];
  if (arrangement === "az") {
    return copy.sort((a, b) => a.name.localeCompare(b.name));
  }
  if (arrangement === "recipe") {
    return copy.sort((a, b) => a.recipeTitles[0]?.localeCompare(b.recipeTitles[0] ?? "") || a.name.localeCompare(b.name));
  }
  if (arrangement === "aisle") {
    return copy.sort((a, b) => a.aisle.localeCompare(b.aisle) || a.name.localeCompare(b.name));
  }
  return copy.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
}

export function groupGroceryItems(items: GroceryItem[], arrangement: GroceryArrangement) {
  const groups = new Map<string, GroceryItem[]>();
  for (const item of items) {
    const key =
      arrangement === "az"
        ? item.name[0]?.toUpperCase() ?? "#"
        : arrangement === "recipe"
          ? item.custom
            ? "Added by you"
            : item.recipeTitles[0] ?? "Other"
          : arrangement === "aisle"
            ? item.aisle
            : GROCERY_CATEGORIES.find((row) => row.id === item.category)?.label ?? "Other";
    const list = groups.get(key) ?? [];
    list.push(item);
    groups.set(key, list);
  }
  return [...groups.entries()];
}
