export type StaffLevel = "member" | "helper" | "lead" | "admin" | "owner";

export type HelperScope =
  | "recipe_reviewer"
  | "community_moderator"
  | "store_steward"
  | "support_helper";

export type RecipeStatus = "draft" | "pending" | "published" | "rejected" | "changes_requested";

export type RecipeCourse = "main" | "side" | "breakfast" | "lunch" | "dessert";

export type RecipeDifficulty = "easy" | "medium" | "hard";

export type MealSlot = "breakfast" | "lunch" | "dinner" | "dessert";

export type GroceryArrangement = "category" | "aisle" | "recipe" | "az";

export type UnitSystem = "metric" | "imperial";

export type CalendarProvider = "google" | "apple" | "outlook" | "yahoo" | "ics";

export type DeclineReason =
  | "too_spicy"
  | "dislike_ingredient"
  | "too_much_work"
  | "already_had_it"
  | "other";

export type GroceryCategory =
  | "produce"
  | "meat"
  | "dairy"
  | "bakery"
  | "pantry"
  | "frozen"
  | "spices"
  | "other";

export type Profile = {
  id: string;
  email: string;
  displayName: string;
  level: StaffLevel;
  scopes: HelperScope[];
  setupComplete: boolean;
};

export type Preferences = {
  userId: string;
  householdSize: number;
  planDays: number;
  leftovers: boolean;
  likes: string[];
  dislikes: string[];
  restrictions: string[];
  arrangement: GroceryArrangement;
  selectedStoreId: string | null;
  selectedLocationId: string | null;
  calendarProvider: CalendarProvider | null;
  unitSystem: UnitSystem;
};

export type RecipeIngredient = {
  name: string;
  quantity: number;
  unit: string;
  category: GroceryCategory;
  packageSize: number;
  packageUnit: string;
  packageLabel: string;
};

export type Recipe = {
  id: string;
  title: string;
  summary: string;
  imageTone: string;
  sourceUrl: string | null;
  sourceName: string | null;
  servings: number;
  prepMinutes: number;
  cookMinutes: number;
  tags: string[];
  course: RecipeCourse;
  difficulty: RecipeDifficulty;
  createdAt: string;
  advancePrepHours: number;
  advancePrepNote: string | null;
  ingredients: RecipeIngredient[];
  steps: string[];
  status: RecipeStatus;
  authorId: string | null;
  reviewNote: string | null;
  pairedSideIds: string[];
};

export const MEAL_SERVINGS_MAX = 16;
export const MEAL_SIDES_MAX = 4;
export const MEAL_CUSTOM_TITLE_MAX = 80;
export const RECIPE_PAIRINGS_MAX = 8;

export type PreviousMeal = {
  recipeId: string;
  sideRecipeIds: string[];
  customTitle?: string | null;
};

export type PlannedMeal = {
  id: string;
  planId: string;
  dayIndex: number;
  date: string;
  recipeId: string;
  sideRecipeIds: string[];
  previousMeals: PreviousMeal[];
  slot: MealSlot;
  leftover: boolean;
  servings: number;
  declined: boolean;
  customTitle: string | null;
};

export type MealPlan = {
  id: string;
  userId: string;
  startDate: string;
  days: number;
  meals: PlannedMeal[];
  createdAt: string;
};

export type DeclineRecord = {
  id: string;
  userId: string;
  planId: string;
  mealId: string;
  recipeId: string;
  reason: DeclineReason;
  note: string;
  createdAt: string;
};

export type HistoryItem = {
  id: string;
  userId: string;
  recipeId: string;
  plannedDate: string;
  createdAt: string;
};

export type GroceryItem = {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  displayQuantity: string;
  category: GroceryCategory;
  aisle: string;
  recipeTitles: string[];
  checked: boolean;
  pantryNote: string | null;
  custom?: boolean;
  packages: number;
  computedPackages: number;
  manualPackages: number | null;
  packageLabel: string;
  packageSize: number;
  packageUnit: string;
  haveAtHome: boolean;
  buyAnyway: boolean;
  recipeNeedChanged: boolean;
};

export type GroceryList = {
  id: string;
  userId: string;
  planId: string;
  arrangement: GroceryArrangement;
  items: GroceryItem[];
  updatedAt: string;
};

export type PantryItem = {
  id: string;
  userId: string;
  name: string;
  quantity: number;
  unit: string;
};

export type Rating = {
  id: string;
  userId: string;
  recipeId: string;
  stars: number;
  createdAt: string;
};

export type Comment = {
  id: string;
  userId: string;
  recipeId: string;
  body: string;
  hidden: boolean;
  reported: boolean;
  createdAt: string;
};

export type RecipePairing = {
  id: string;
  recipeId: string;
  sideRecipeId: string;
  userId: string;
  createdAt: string;
};

export type Store = {
  id: string;
  name: string;
  status: "pending" | "validated" | "sent_back";
  reviewNote: string | null;
};

export type StoreLocation = {
  id: string;
  storeId: string;
  label: string;
  city: string;
};

export type AisleOrder = {
  id: string;
  storeId: string;
  locationId: string | null;
  aisles: { category: GroceryCategory; aisle: string }[];
  status: "pending" | "validated" | "sent_back";
};

export type RoleHistory = {
  id: string;
  actorId: string;
  targetUserId: string;
  action: string;
  createdAt: string;
};

export type SessionUser = Profile & {
  preferences: Preferences | null;
};

export type DemoAccount = {
  email: string;
  displayName: string;
  level: StaffLevel;
  scopes: HelperScope[];
};
