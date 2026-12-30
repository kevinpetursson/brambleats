"use client";

import { useEffect, useState } from "react";
import { StaffGate } from "@/components/StaffGate";
import { api } from "@/lib/client";
import type { Recipe } from "@/lib/types";

export default function RecipeQueuePage() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);

  async function load() {
    const data = await api<{ recipes: Recipe[] }>("/api/v1/staff/recipes");
    setRecipes(data.recipes);
  }

  useEffect(() => {
    api<{ recipes: Recipe[] }>("/api/v1/staff/recipes")
      .then((data) => setRecipes(data.recipes))
      .catch(() => undefined);
  }, []);

  async function review(recipeId: string, status: Recipe["status"]) {
    await api("/api/v1/staff/recipes", {
      method: "POST",
      body: JSON.stringify({ recipeId, status }),
    });
    await load();
  }

  return (
    <StaffGate path="/api/v1/staff/recipes">
      <div className="stack">
        <h1>Recipe review</h1>
        {recipes.length === 0 ? <p className="muted">No recipes waiting.</p> : null}
        {recipes.map((recipe) => (
          <article key={recipe.id} className="card stack">
            <h2>{recipe.title}</h2>
            <p className="muted">{recipe.course ?? "main"}</p>
            <p>{recipe.summary}</p>
            <div className="row">
              <button className="btn" type="button" onClick={() => review(recipe.id, "published")}>
                Approve
              </button>
              <button className="btn secondary" type="button" onClick={() => review(recipe.id, "changes_requested")}>
                Request changes
              </button>
              <button className="btn ghost" type="button" onClick={() => review(recipe.id, "rejected")}>
                Reject
              </button>
            </div>
          </article>
        ))}
      </div>
    </StaffGate>
  );
}
