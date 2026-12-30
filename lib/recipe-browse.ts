import type { Rating, Recipe, RecipeCourse, RecipeDifficulty } from "@/lib/types";

export const COURSE_FILTERS: { id: RecipeCourse | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "main", label: "Main" },
  { id: "side", label: "Side" },
  { id: "breakfast", label: "Breakfast" },
  { id: "lunch", label: "Lunch" },
  { id: "dessert", label: "Dessert" },
];

export const PROTEIN_FILTERS = [
  { id: "all", label: "Any protein" },
  { id: "chicken", label: "Chicken" },
  { id: "beef", label: "Beef" },
  { id: "pork", label: "Pork" },
  { id: "turkey", label: "Turkey" },
  { id: "seafood", label: "Seafood" },
  { id: "tofu", label: "Tofu" },
  { id: "vegetarian", label: "Vegetarian" },
] as const;

export const RATING_FILTERS = [
  { id: "all", label: "Any rating" },
  { id: "4", label: "4+ stars" },
  { id: "3", label: "3+ stars" },
  { id: "unrated", label: "Unrated" },
] as const;

export const OTHER_FILTERS = [
  { id: "all", label: "Anything else" },
  { id: "quick", label: "≤30 min" },
  { id: "easy", label: "Easy" },
  { id: "prep", label: "Prep ahead" },
] as const;

export const RECIPE_SORTS = [
  { id: "rating", label: "Top rated" },
  { id: "newest", label: "Newest" },
  { id: "oldest", label: "Oldest" },
  { id: "easy", label: "Easiest" },
  { id: "time", label: "Quickest" },
  { id: "title", label: "A to Z" },
] as const;

export type ProteinFilter = (typeof PROTEIN_FILTERS)[number]["id"];
export type RatingFilter = (typeof RATING_FILTERS)[number]["id"];
export type OtherFilter = (typeof OTHER_FILTERS)[number]["id"];
export type RecipeSort = (typeof RECIPE_SORTS)[number]["id"];

export type RecipeFilters = {
  course: RecipeCourse | "all";
  protein: ProteinFilter;
  rating: RatingFilter;
  other: OtherFilter;
};

const DIFFICULTY_RANK: Record<RecipeDifficulty, number> = {
  easy: 0,
  medium: 1,
  hard: 2,
};

export function totalMinutes(recipe: Recipe) {
  return recipe.prepMinutes + recipe.cookMinutes;
}

export function deriveDifficulty(minutes: number): RecipeDifficulty {
  if (minutes <= 30) return "easy";
  if (minutes <= 55) return "medium";
  return "hard";
}

export function difficultyLabel(difficulty: RecipeDifficulty | undefined) {
  if (difficulty === "easy") return "Easy";
  if (difficulty === "hard") return "Hard";
  return "Medium";
}

export function courseLabel(course: RecipeCourse | undefined) {
  if (course === "side") return "Side dish";
  if (course === "breakfast") return "Breakfast";
  if (course === "lunch") return "Lunch";
  if (course === "dessert") return "Dessert";
  return "Main course";
}

export function needsAdvancePrep(recipe: Pick<Recipe, "advancePrepHours" | "advancePrepNote">) {
  return (recipe.advancePrepHours ?? 0) > 0 || Boolean(recipe.advancePrepNote);
}

export function previousIsoDate(isoDate: string) {
  const date = new Date(`${isoDate}T12:00:00`);
  date.setDate(date.getDate() - 1);
  return date.toISOString().slice(0, 10);
}

export function recipeAverage(ratings: Rating[], recipeId: string) {
  const stars = ratings.filter((item) => item.recipeId === recipeId).map((item) => item.stars);
  if (stars.length === 0) return null;
  return stars.reduce((sum, value) => sum + value, 0) / stars.length;
}

function recipeText(recipe: Recipe) {
  return `${recipe.title} ${recipe.summary} ${recipe.tags.join(" ")} ${recipe.ingredients
    .map((item) => item.name)
    .join(" ")}`.toLowerCase();
}

export function matchesProtein(recipe: Recipe, protein: ProteinFilter) {
  if (protein === "all") return true;
  const text = recipeText(recipe);
  if (protein === "vegetarian") {
    return recipe.tags.includes("vegetarian") || recipe.tags.includes("vegan");
  }
  if (protein === "seafood") {
    return recipe.tags.includes("seafood") || /salmon|shrimp|fish|cod|tuna/.test(text);
  }
  return recipe.tags.includes(protein) || text.includes(protein);
}

export function filterRecipes(recipes: Recipe[], ratings: Rating[], filters: RecipeFilters) {
  return recipes.filter((recipe) => {
    if (filters.course !== "all" && recipe.course !== filters.course) return false;
    if (!matchesProtein(recipe, filters.protein)) return false;
    const average = recipeAverage(ratings, recipe.id);
    if (filters.rating === "unrated" && average != null) return false;
    if (filters.rating === "4" && (average == null || average < 4)) return false;
    if (filters.rating === "3" && (average == null || average < 3)) return false;
    if (filters.other === "quick" && totalMinutes(recipe) > 30) return false;
    if (filters.other === "easy" && recipe.difficulty !== "easy") return false;
    if (filters.other === "prep" && !needsAdvancePrep(recipe)) return false;
    return true;
  });
}

export function sortRecipes(recipes: Recipe[], ratings: Rating[], sort: RecipeSort) {
  const copy = [...recipes];
  copy.sort((a, b) => {
    if (sort === "rating") {
      return (recipeAverage(ratings, b.id) ?? -1) - (recipeAverage(ratings, a.id) ?? -1) || a.title.localeCompare(b.title);
    }
    if (sort === "newest") return (b.createdAt ?? "").localeCompare(a.createdAt ?? "") || a.title.localeCompare(b.title);
    if (sort === "oldest") return (a.createdAt ?? "").localeCompare(b.createdAt ?? "") || a.title.localeCompare(b.title);
    if (sort === "easy") {
      return (
        DIFFICULTY_RANK[a.difficulty ?? "medium"] - DIFFICULTY_RANK[b.difficulty ?? "medium"] ||
        totalMinutes(a) - totalMinutes(b)
      );
    }
    if (sort === "time") return totalMinutes(a) - totalMinutes(b) || a.title.localeCompare(b.title);
    return a.title.localeCompare(b.title);
  });
  return copy;
}
