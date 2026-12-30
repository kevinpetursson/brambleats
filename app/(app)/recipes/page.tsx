"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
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
import type { Rating, Recipe, RecipeCourse } from "@/lib/types";

export default function RecipesPage() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [ratings, setRatings] = useState<Rating[]>([]);
  const [error, setError] = useState("");
  const [course, setCourse] = useState<RecipeCourse | "all">("all");
  const [protein, setProtein] = useState<ProteinFilter>("all");
  const [other, setOther] = useState<OtherFilter>("all");
  const [sort, setSort] = useState<RecipeSort>("rating");

  useEffect(() => {
    api<{ recipes: Recipe[]; ratings: Rating[] }>("/api/v1/recipes")
      .then((data) => {
        setRecipes(data.recipes);
        setRatings(data.ratings ?? []);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load recipes."));
  }, []);

  const visible = useMemo(
    () => sortRecipes(filterRecipes(recipes, ratings, { course, protein, rating: "all", other }), ratings, sort),
    [recipes, ratings, course, protein, other, sort],
  );

  return (
    <div className="stack">
      <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
        <h1 style={{ margin: 0 }}>Recipes</h1>
        <Link className="btn" href="/recipes/new">
          Submit a recipe
        </Link>
      </div>
      <div className="recipe-filters">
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
        return (
          <Link key={recipe.id} href={`/recipes/${recipe.id}`} className="card" style={{ textDecoration: "none" }}>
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
        );
      })}
      {error ? <p style={{ color: "var(--red)" }}>{error}</p> : null}
    </div>
  );
}
