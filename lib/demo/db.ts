import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createId } from "@/lib/ids";
import {
  DEMO_ACCOUNTS,
  SEED_AISLES,
  SEED_COMMENTS,
  SEED_LOCATIONS,
  SEED_RECIPES,
  SEED_STORES,
} from "@/lib/seed/catalog";
import { buildGroceryList } from "@/lib/grocery";
import { deriveDifficulty } from "@/lib/recipe-browse";
import { toStoredMeasure } from "@/lib/units";
import { seedPairingsFromRecipes, syncRecipePairings, uniqueSideIds } from "@/lib/pairings";
import { mealSideIds, pickSide } from "@/lib/planner";
import type {
  AisleOrder,
  Comment,
  DeclineRecord,
  GroceryList,
  HistoryItem,
  MealPlan,
  PantryItem,
  PlannedMeal,
  Preferences,
  Profile,
  Rating,
  Recipe,
  RecipePairing,
  RoleHistory,
  Store,
  StoreLocation,
} from "@/lib/types";
import { MEAL_SERVINGS_MAX, MEAL_SIDES_MAX } from "@/lib/types";

export type DemoDb = {
  users: Profile[];
  sessions: Record<string, string>;
  preferences: Record<string, Preferences>;
  recipes: Recipe[];
  plans: MealPlan[];
  declines: DeclineRecord[];
  history: HistoryItem[];
  groceryLists: GroceryList[];
  pantry: PantryItem[];
  ratings: Rating[];
  comments: Comment[];
  pairings: RecipePairing[];
  stores: Store[];
  locations: StoreLocation[];
  aisles: AisleOrder[];
  roleHistory: RoleHistory[];
  siteName: string;
};

const dataDir = path.join(process.cwd(), ".data");
const dataFile = path.join(dataDir, "demo-db.json");

function seedDb(): DemoDb {
  const users: Profile[] = DEMO_ACCOUNTS.map((account, index) => ({
    id: index === 0 ? "user_cook" : `user_${account.level}_${index}`,
    email: account.email,
    displayName: account.displayName,
    level: account.level,
    scopes: account.scopes,
    setupComplete: account.level !== "member",
  }));

  return {
    users,
    sessions: {},
    preferences: {},
    recipes: structuredClone(SEED_RECIPES),
    plans: [],
    declines: [],
    history: [],
    groceryLists: [],
    pantry: [
      { id: "pantry_oil", userId: "user_cook", name: "olive oil", quantity: 200, unit: "ml" },
    ],
    ratings: [],
    comments: structuredClone(SEED_COMMENTS),
    pairings: seedPairingsFromRecipes(SEED_RECIPES),
    stores: structuredClone(SEED_STORES),
    locations: structuredClone(SEED_LOCATIONS),
    aisles: structuredClone(SEED_AISLES),
    roleHistory: [],
    siteName: "Brambleats",
  };
}

let memory: DemoDb | null = null;

export async function loadDemoDb() {
  if (!memory) {
    try {
      const raw = await readFile(dataFile, "utf8");
      memory = JSON.parse(raw) as DemoDb;
      for (const [userId, preferences] of Object.entries(memory.preferences)) {
        memory.preferences[userId] = { ...defaultPreferences(userId), ...preferences };
      }
    } catch {
      memory = seedDb();
      await saveDemoDb(memory);
      return memory;
    }
  }
  if (migrateDemoDb(memory)) await saveDemoDb(memory);
  return memory;
}

export async function saveDemoDb(db: DemoDb) {
  memory = db;
  await mkdir(dataDir, { recursive: true });
  await writeFile(dataFile, JSON.stringify(db, null, 2), "utf8");
}

export async function resetDemoDb() {
  memory = seedDb();
  await saveDemoDb(memory);
  return memory;
}

export function defaultPreferences(userId: string): Preferences {
  return {
    userId,
    householdSize: 4,
    planDays: 7,
    leftovers: true,
    likes: [],
    dislikes: [],
    restrictions: [],
    arrangement: "category",
    selectedStoreId: "store_freshmart",
    selectedLocationId: "loc_fresh_1",
    calendarProvider: null,
    unitSystem: "metric",
  };
}

export function findUserByEmail(db: DemoDb, email: string) {
  return db.users.find((user) => user.email.toLowerCase() === email.toLowerCase()) ?? null;
}

export function currentPlan(db: DemoDb, userId: string) {
  const plan = [...db.plans].reverse().find((item) => item.userId === userId) ?? null;
  if (plan) normalizePlanMeals(db, plan);
  return plan;
}

export function clampMealServings(value: number) {
  return Math.min(MEAL_SERVINGS_MAX, Math.max(1, Math.round(value)));
}

export function normalizePlanMeals(db: DemoDb, plan: MealPlan) {
  const householdSize = db.preferences[plan.userId]?.householdSize ?? 4;
  for (const meal of plan.meals) {
    normalizeMeal(meal, householdSize);
  }
}

function normalizeMeal(meal: PlannedMeal, householdSize: number) {
  meal.leftover = false;
  meal.servings = clampMealServings(meal.servings || householdSize);
  meal.slot = meal.slot ?? "dinner";
  meal.sideRecipeIds = mealSideIds(meal).slice(0, MEAL_SIDES_MAX);
  meal.previousMeals = Array.isArray(meal.previousMeals)
    ? meal.previousMeals.map((item) => ({
        ...item,
        customTitle: item.customTitle ?? null,
      }))
    : [];
  meal.customTitle = meal.customTitle?.trim() ? meal.customTitle : null;
  delete (meal as PlannedMeal & { sideRecipeId?: string | null }).sideRecipeId;
}

function migrateDemoDb(db: DemoDb) {
  let changed = false;
  const groceryUsers = new Set<string>();
  for (const recipe of SEED_RECIPES) {
    const index = db.recipes.findIndex((item) => item.id === recipe.id);
    if (index === -1) {
      db.recipes.push(structuredClone(recipe));
      changed = true;
    } else {
      const current = db.recipes[index];
      const next = {
        ...structuredClone(recipe),
        status: current.status,
        authorId: current.authorId,
        reviewNote: current.reviewNote,
        pairedSideIds: uniqueSideIds([...(current.pairedSideIds ?? []), ...(recipe.pairedSideIds ?? [])]),
      };
      if (JSON.stringify(current) !== JSON.stringify(next)) {
        db.recipes[index] = next;
        changed = true;
      }
    }
  }
  for (const recipe of db.recipes) {
    if (!recipe.course) {
      recipe.course = "main";
      changed = true;
    }
    if (!recipe.createdAt) {
      recipe.createdAt = "2026-11-01T12:00:00.000Z";
      changed = true;
    }
    if (!recipe.difficulty) {
      recipe.difficulty = deriveDifficulty(recipe.prepMinutes + recipe.cookMinutes);
      changed = true;
    }
    if (recipe.advancePrepHours == null) {
      recipe.advancePrepHours = 0;
      changed = true;
    }
    if (recipe.advancePrepNote === undefined) {
      recipe.advancePrepNote = null;
      changed = true;
    }
    if (!Array.isArray(recipe.pairedSideIds)) {
      recipe.pairedSideIds = [];
      changed = true;
    } else {
      const nextIds = uniqueSideIds(recipe.pairedSideIds);
      if (nextIds.join() !== recipe.pairedSideIds.join()) {
        recipe.pairedSideIds = nextIds;
        changed = true;
      }
    }
    for (const ingredient of recipe.ingredients) {
      const stored = toStoredMeasure(ingredient.quantity, ingredient.unit);
      if (stored.unit !== ingredient.unit || stored.quantity !== ingredient.quantity) {
        ingredient.quantity = stored.quantity;
        ingredient.unit = stored.unit;
        changed = true;
      }
      const storedPackage = toStoredMeasure(ingredient.packageSize, ingredient.packageUnit);
      if (storedPackage.unit === "g" || storedPackage.unit === "ml") {
        if (storedPackage.unit !== ingredient.packageUnit || storedPackage.quantity !== ingredient.packageSize) {
          ingredient.packageSize = storedPackage.quantity;
          ingredient.packageUnit = storedPackage.unit;
          changed = true;
        }
      }
    }
  }
  for (const plan of db.plans) {
    const householdSize = db.preferences[plan.userId]?.householdSize ?? 4;
    const preferences = db.preferences[plan.userId] ?? defaultPreferences(plan.userId);
    const usedSides: string[] = [];
    for (const meal of plan.meals) {
      const nextServings = clampMealServings(meal.servings || householdSize);
      const legacyMeal = meal as PlannedMeal & { sideRecipeId?: string | null };
      const missingSides = !Array.isArray(legacyMeal.sideRecipeIds);
      const missingCustom = meal.customTitle === undefined;
      if (meal.leftover || meal.servings !== nextServings || !meal.slot || missingSides || missingCustom) {
        meal.leftover = false;
        meal.servings = nextServings;
        meal.slot = meal.slot ?? "dinner";
        if (missingSides) {
          const existing = mealSideIds(legacyMeal);
          if (existing.length > 0 || legacyMeal.sideRecipeId === null) {
            meal.sideRecipeIds = existing;
          } else {
            const main = db.recipes.find((recipe) => recipe.id === meal.recipeId);
            const side = main ? pickSide(db.recipes, preferences, main, usedSides) : null;
            meal.sideRecipeIds = side ? [side.id] : [];
          }
          delete legacyMeal.sideRecipeId;
        }
        meal.sideRecipeIds = mealSideIds(meal).slice(0, MEAL_SIDES_MAX);
        meal.customTitle = meal.customTitle?.trim() ? meal.customTitle : null;
        usedSides.push(...meal.sideRecipeIds);
        changed = true;
        groceryUsers.add(plan.userId);
      } else {
        usedSides.push(...mealSideIds(meal));
      }
    }
  }
  if (!Array.isArray(db.pairings)) {
    db.pairings = [];
    changed = true;
  }
  const pairingKeys = new Set(db.pairings.map((item) => `${item.recipeId}:${item.sideRecipeId}`));
  for (const pairing of seedPairingsFromRecipes(SEED_RECIPES)) {
    const key = `${pairing.recipeId}:${pairing.sideRecipeId}`;
    if (!pairingKeys.has(key)) {
      db.pairings.push(pairing);
      pairingKeys.add(key);
      changed = true;
    }
  }
  const recipeIds = new Set(db.recipes.map((recipe) => recipe.id));
  const sideIds = new Set(db.recipes.filter((recipe) => (recipe.course ?? "main") === "side").map((recipe) => recipe.id));
  const keptPairings = db.pairings.filter(
    (item) => recipeIds.has(item.recipeId) && sideIds.has(item.sideRecipeId) && item.recipeId !== item.sideRecipeId,
  );
  if (keptPairings.length !== db.pairings.length) {
    db.pairings = keptPairings;
    changed = true;
  }
  const beforePairings = JSON.stringify(db.recipes.map((recipe) => recipe.pairedSideIds ?? []));
  syncRecipePairings(db.recipes, db.pairings);
  if (JSON.stringify(db.recipes.map((recipe) => recipe.pairedSideIds ?? [])) !== beforePairings) {
    changed = true;
  }
  if (changed) {
    for (const plan of db.plans) groceryUsers.add(plan.userId);
  }
  for (const list of db.groceryLists) {
    if (list.items.some((item) => item.packages == null || item.haveAtHome == null || item.packageSize == null)) {
      groceryUsers.add(list.userId);
      changed = true;
    }
  }
  for (const userId of groceryUsers) {
    refreshGroceryList(db, userId);
  }
  return changed;
}

export function refreshGroceryList(db: DemoDb, userId: string) {
  const plan = currentPlan(db, userId);
  if (!plan) return null;
  const preferences = db.preferences[userId] ?? defaultPreferences(userId);
  const aisle =
    db.aisles.find((row) => row.locationId === preferences.selectedLocationId && row.status === "validated") ?? null;
  const previous = db.groceryLists.find((list) => list.userId === userId) ?? null;
  const grocery = buildGroceryList({
    userId,
    plan,
    recipes: db.recipes,
    preferences,
    pantry: db.pantry.filter((item) => item.userId === userId),
    aisleOrder: aisle,
    previous,
  });
  db.groceryLists = db.groceryLists.filter((list) => list.userId !== userId);
  db.groceryLists.push(grocery);
  return grocery;
}

export function recordRoleChange(db: DemoDb, actorId: string, targetUserId: string, action: string) {
  db.roleHistory.push({
    id: createId("role"),
    actorId,
    targetUserId,
    action,
    createdAt: new Date().toISOString(),
  });
}
