"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { api } from "@/lib/client";
import { parseRecipeServings, scaledQuantity } from "@/lib/recipe-servings";
import type { Preferences, Recipe, UnitSystem } from "@/lib/types";
import { formatStoredMeasure } from "@/lib/units";

function PrintRecipeView() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const requestedServings = parseRecipeServings(searchParams.get("servings"));
  const requestedUnits = searchParams.get("units");
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [pairedSides, setPairedSides] = useState<Recipe[]>([]);
  const [unitSystem, setUnitSystem] = useState<UnitSystem>(
    requestedUnits === "imperial" ? "imperial" : "metric",
  );

  useEffect(() => {
    Promise.all([
      api<{ recipe: Recipe; pairedSides?: Recipe[] }>(`/api/v1/recipes/${params.id}`),
      api<{ user: { preferences: Preferences | null } | null }>("/api/v1/me"),
    ]).then(([data, me]) => {
      setRecipe(data.recipe);
      setPairedSides(data.pairedSides ?? []);
      if (requestedUnits !== "imperial" && requestedUnits !== "metric") {
        setUnitSystem(me.user?.preferences?.unitSystem ?? "metric");
      }
    });
  }, [params.id, requestedUnits]);

  if (!recipe) return <main className="app-main">Loading recipe…</main>;

  const servings = requestedServings ?? recipe.servings;

  return (
    <main className="app-main">
      <p className="no-print">
        <button className="btn" type="button" onClick={() => window.print()}>
          Print
        </button>
      </p>
      <div className="meal-photo" style={{ background: recipe.imageTone, height: 180 }} />
      <h1>{recipe.title}</h1>
      <p className="muted">Serves {servings}</p>
      <p>{recipe.summary}</p>
      {recipe.advancePrepHours > 0 || recipe.advancePrepNote ? (
        <p>
          {`Prep ahead${recipe.advancePrepHours ? ` (${recipe.advancePrepHours} hours)` : ""}: `}
          {recipe.advancePrepNote ?? "This recipe needs prep before cooking day."}
        </p>
      ) : null}
      {recipe.sourceUrl ? (
        <p>
          Adapted from {recipe.sourceName ?? recipe.sourceUrl}: {recipe.sourceUrl}
        </p>
      ) : null}
      <h2>Ingredients</h2>
      <ul>
        {recipe.ingredients.map((item) => (
          <li key={item.name}>
            {formatStoredMeasure(scaledQuantity(item.quantity, recipe.servings, servings), item.unit, unitSystem)}{" "}
            {item.name}
          </li>
        ))}
      </ul>
      <h2>Steps</h2>
      <ol>
        {recipe.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      {pairedSides.length > 0 ? (
        <>
          <h2>Pairs well with</h2>
          <ul>
            {pairedSides.map((side) => (
              <li key={side.id}>{side.title}</li>
            ))}
          </ul>
        </>
      ) : null}
    </main>
  );
}

export default function PrintRecipePage() {
  return (
    <Suspense fallback={<main className="app-main">Loading recipe…</main>}>
      <PrintRecipeView />
    </Suspense>
  );
}
