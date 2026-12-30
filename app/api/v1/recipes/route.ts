import { error, json, requireUser } from "@/lib/api";
import { loadDemoDb, saveDemoDb } from "@/lib/demo/db";
import { createId } from "@/lib/ids";
import { addPairing, uniqueSideIds } from "@/lib/pairings";
import { deriveDifficulty } from "@/lib/recipe-browse";
import type { Recipe, RecipeCourse, RecipeDifficulty, RecipeIngredient } from "@/lib/types";
import { parseIngredientLine } from "@/lib/units";

const COURSES: RecipeCourse[] = ["main", "side", "breakfast", "lunch", "dessert"];

export async function GET() {
  const { user, response } = await requireUser();
  if (!user) return response;
  const db = await loadDemoDb();
  const recipes = db.recipes.filter(
    (recipe) => recipe.status === "published" || recipe.authorId === user.id,
  );
  return json({ recipes, ratings: db.ratings });
}

export async function POST(request: Request) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const body = (await request.json()) as Partial<Recipe> & {
    ingredientsText?: string;
    stepsText?: string;
  };
  if (!body.title || !body.summary) return error("Add a title and short summary.");
  const ingredients: RecipeIngredient[] = (body.ingredientsText ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const parsed = parseIngredientLine(line) ?? { name: line, quantity: 1, unit: "each" };
      return {
        name: parsed.name,
        quantity: parsed.quantity,
        unit: parsed.unit,
        category: "other" as const,
        packageSize: parsed.quantity,
        packageUnit: parsed.unit,
        packageLabel: parsed.name,
      };
    });
  const steps = (body.stepsText ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  if (ingredients.length === 0 || steps.length === 0) {
    return error("Add at least one ingredient and one step.");
  }
  const db = await loadDemoDb();
  const prepMinutes = Number(body.prepMinutes ?? 15);
  const cookMinutes = Number(body.cookMinutes ?? 20);
  const difficulty: RecipeDifficulty =
    body.difficulty === "easy" || body.difficulty === "hard" || body.difficulty === "medium"
      ? body.difficulty
      : deriveDifficulty(prepMinutes + cookMinutes);
  const advancePrepHours = Math.max(0, Number(body.advancePrepHours ?? 0) || 0);
  const recipe: Recipe = {
    id: createId("recipe"),
    title: body.title,
    summary: body.summary,
    imageTone: "#c9a15b",
    sourceUrl: body.sourceUrl ?? null,
    sourceName: body.sourceName ?? null,
    servings: Number(body.servings ?? 4),
    prepMinutes,
    cookMinutes,
    tags: body.tags ?? [],
    course: COURSES.includes(body.course as RecipeCourse) ? (body.course as RecipeCourse) : "main",
    difficulty,
    createdAt: new Date().toISOString(),
    advancePrepHours,
    advancePrepNote: advancePrepHours > 0 ? (body.advancePrepNote?.trim() || "Prep this recipe ahead of time.") : null,
    ingredients,
    steps,
    status: "pending",
    authorId: user.id,
    reviewNote: null,
    pairedSideIds: [],
  };
  db.recipes.push(recipe);
  db.pairings ??= [];
  for (const sideId of uniqueSideIds(body.pairedSideIds)) {
    const side = db.recipes.find((item) => item.id === sideId);
    if (!side) continue;
    addPairing(db.pairings, db.recipes, recipe, side, user.id);
  }
  await saveDemoDb(db);
  return json({ recipe });
}
