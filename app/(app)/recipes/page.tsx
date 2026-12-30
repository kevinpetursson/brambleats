"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { PlanPickBanner } from "@/components/PlanPickBanner";
import { api } from "@/lib/client";
import {
  COURSE_FILTERS,
  OTHER_FILTERS,
  PROTEIN_FILTERS,
  RECIPE_SORTS,
  courseLabel,
  difficultyLabel,
  filterRecipes,
  needsAdvancePrep,
  recipeAverage,
  sortRecipes,
  totalMinutes,
  type OtherFilter,
  type ProteinFilter,
  type RecipeSort,
} from "@/lib/recipe-browse";
import type { MealPlan, Rating, Recipe, RecipeCourse } from "@/lib/types";

export default function RecipesPage() {
  return (
    <Suspense fallback={<p>Loading recipes…</p>}>
      <RecipesView />
    </Suspense>
  );
}

function RecipesView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const mealId = searchParams.get("meal");
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [plan, setPlan] = useState<MealPlan | null>(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [course, setCourse] = useState<RecipeCourse | "all">(mealId ? "main" : "all");
  const [protein, setProtein] = useState<ProteinFilter>("all");
  const [other, setOther] = useState<OtherFilter>("all");
  const [sort, setSort] = useState<RecipeSort>("rating");

  useEffect(() => {
    Promise.all([
      api<{ recipes: Recipe[]; ratings: Rating[] }>("/api/v1/recipes"),
      mealId ? api<{ plan: MealPlan | null }>("/api/v1/plans") : Promise.resolve({ plan: null }),
    ])
      .then(([data, planData]) => {
        setRecipes(data.recipes);
        setRatings(data.ratings ?? []);
        setPlan(planData.plan);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load recipes."));
  }, [mealId]);

  const pickMeal = plan?.meals.find((meal) => meal.id === mealId) ?? null;
  const picking = Boolean(mealId && pickMeal);

  const visible = useMemo(() => {
    const catalog = picking
      ? recipes.filter((recipe) => recipe.status === "published" && (recipe.course ?? "main") === "main")
      : recipes;
    return sortRecipes(filterRecipes(catalog, ratings, { course, protein, rating: "all", other }), ratings, sort);
  }, [recipes, ratings, course, protein, other, sort, picking]);

  async function assignRecipe(recipeId: string) {
    if (!pickMeal) return;
    setBusyId(recipeId);
    setError("");
    try {
      await api(`/api/v1/meals/${pickMeal.id}`, {
        method: "PUT",
        body: JSON.stringify({ recipeId }),
      });
      router.push(`/plan?focus=${pickMeal.date}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not use that recipe.");
      setBusyId("");
    }
  }

  return (
    <div className="stack">
      <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
        <h1 style={{ margin: 0 }}>Recipes</h1>
        {picking ? null : (
          <Link className="btn" href="/recipes/new">
            Submit a recipe
          </Link>
        )}
      </div>
      <PlanPickBanner meal={picking ? pickMeal : null} />
      <div className="recipe-filters">
        {picking ? null : (
          <select
            aria-label="Course"
            value={course}
            onChange={(event) => setCourse(event.target.value as RecipeCourse | "all")}
          >
            {COURSE_FILTERS.map((option) => (
              <option key={option.id} value={option.id}>
                {option.id === "all" ? "Course" : option.label}
              </option>
            ))}
          </select>
        )}
        <select
          aria-label="Protein"
          value={protein}
          onChange={(event) => setProtein(event.target.value as ProteinFilter)}
        >
          {PROTEIN_FILTERS.map((option) => (
            <option key={option.id} value={option.id}>
              {option.id === "all" ? "Protein" : option.label}
            </option>
          ))}
        </select>
        <select
          aria-label="Other filters"
          value={other}
          onChange={(event) => setOther(event.target.value as OtherFilter)}
        >
          {OTHER_FILTERS.map((option) => (
            <option key={option.id} value={option.id}>
              {option.id === "all" ? "More" : option.label}
            </option>
          ))}
        </select>
        <select
          aria-label="Sort recipes"
          value={sort}
          onChange={(event) => setSort(event.target.value as RecipeSort)}
        >
          {RECIPE_SORTS.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
      {recipes.length === 0 && !error ? <p className="muted">No recipes to show yet.</p> : null}
      {recipes.length > 0 && visible.length === 0 ? (
        <p className="muted">No recipes match those filters.</p>
      ) : null}
      {visible.map((recipe) => {
        const average = recipeAverage(ratings, recipe.id);
        const href = picking
          ? `/recipes/${recipe.id}?meal=${pickMeal?.id}`
          : `/recipes/${recipe.id}`;
        return (
          <article key={recipe.id} className="card">
            <Link href={href} style={{ textDecoration: "none" }}>
              <div className="meal-photo" style={{ background: recipe.imageTone, marginBottom: 12 }} />
              <h2 style={{ margin: 0 }}>{recipe.title}</h2>
              <p className="muted">
                {courseLabel(recipe.course)} · {totalMinutes(recipe)} min · {difficultyLabel(recipe.difficulty)}
                {average ? ` · ${average.toFixed(1)} stars` : ""}
                {needsAdvancePrep(recipe) ? " · Prep ahead" : ""}
              </p>
              <p className="muted">{recipe.summary}</p>
              {recipe.status !== "published" ? <p>Status: {recipe.status.replace("_", " ")}</p> : null}
            </Link>
            {picking && (recipe.course ?? "main") === "main" ? (
              <button
                className="btn"
                type="button"
                disabled={Boolean(busyId)}
                onClick={() => assignRecipe(recipe.id)}
              >
                {busyId === recipe.id ? "Adding…" : "Use this dinner"}
              </button>
            ) : null}
          </article>
        );
      })}
      {error ? <p style={{ color: "var(--red)" }}>{error}</p> : null}
    </div>
  );
}
