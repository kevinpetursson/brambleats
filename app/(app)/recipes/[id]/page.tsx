"use client";

import { FormEvent, Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/client";
import { parseRecipeServings, printRecipeHref, scaledQuantity } from "@/lib/recipe-servings";
import { formatDay } from "@/lib/ids";
import { RecipePairs } from "@/components/RecipePairs";
import { courseLabel, difficultyLabel, needsAdvancePrep } from "@/lib/recipe-browse";
import type { Comment, Preferences, Rating, Recipe, UnitSystem } from "@/lib/types";
import { formatStoredMeasure } from "@/lib/units";

function RecipeView() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedServings = parseRecipeServings(searchParams.get("servings"));
  const mealId = searchParams.get("meal");
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [average, setAverage] = useState<number | null>(null);
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [unitSystem, setUnitSystem] = useState<UnitSystem>("metric");
  const [pickDate, setPickDate] = useState<string | null>(null);
  const [using, setUsing] = useState(false);
  const [pairedSides, setPairedSides] = useState<Recipe[]>([]);
  const [pairedMains, setPairedMains] = useState<Recipe[]>([]);
  const [sideChoices, setSideChoices] = useState<Recipe[]>([]);
  const [canSuggestPairing, setCanSuggestPairing] = useState(false);
  const [canRemoveIds, setCanRemoveIds] = useState<string[]>([]);
  const [pairingBusy, setPairingBusy] = useState(false);

  type RecipePayload = {
    recipe: Recipe;
    comments: Comment[];
    average: number | null;
    myRating: Rating | null;
    pairedSides?: Recipe[];
    pairedMains?: Recipe[];
    pairings?: { sideRecipeId: string; canRemove: boolean }[];
    canSuggestPairing?: boolean;
    sideChoices?: Recipe[];
  };

  const applyRecipe = useCallback((data: RecipePayload) => {
    setRecipe(data.recipe);
    setComments(data.comments.filter((item) => !item.hidden));
    setAverage(data.average);
    if (data.myRating) setStars(data.myRating.stars);
    setPairedSides(data.pairedSides ?? []);
    setPairedMains(data.pairedMains ?? []);
    setSideChoices(data.sideChoices ?? []);
    setCanSuggestPairing(Boolean(data.canSuggestPairing));
    setCanRemoveIds((data.pairings ?? []).filter((item) => item.canRemove).map((item) => item.sideRecipeId));
  }, []);

  async function load() {
    const data = await api<RecipePayload>(`/api/v1/recipes/${params.id}`);
    applyRecipe(data);
  }

  useEffect(() => {
    Promise.all([
      api<RecipePayload>(`/api/v1/recipes/${params.id}`),
      api<{ user: { preferences: Preferences | null } | null }>("/api/v1/me"),
    ])
      .then(([data, me]) => {
        applyRecipe(data);
        setUnitSystem(me.user?.preferences?.unitSystem ?? "metric");
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load the recipe."));
  }, [params.id, applyRecipe]);

  useEffect(() => {
    if (!mealId) return;
    api<{ plan: { meals: { id: string; date: string }[] } | null }>("/api/v1/plans")
      .then((data) => {
        setPickDate(data.plan?.meals.find((meal) => meal.id === mealId)?.date ?? null);
      })
      .catch(() => setPickDate(null));
  }, [mealId]);

  async function useForPlan() {
    if (!mealId || !recipe) return;
    setUsing(true);
    setError("");
    try {
      await api(`/api/v1/meals/${mealId}`, {
        method: "PUT",
        body: JSON.stringify({ recipeId: recipe.id }),
      });
      router.push(pickDate ? `/plan?focus=${pickDate}` : "/plan");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not use that recipe.");
      setUsing(false);
    }
  }

  async function saveUnitSystem(next: UnitSystem) {
    setUnitSystem(next);
    await api("/api/v1/preferences", {
      method: "PUT",
      body: JSON.stringify({ unitSystem: next }),
    });
  }

  async function saveRating() {
    await api(`/api/v1/recipes/${params.id}/rating`, {
      method: "POST",
      body: JSON.stringify({ stars }),
    });
    await load();
  }

  async function saveComment(event: FormEvent) {
    event.preventDefault();
    await api(`/api/v1/recipes/${params.id}/comments`, {
      method: "POST",
      body: JSON.stringify({ body: comment }),
    });
    setComment("");
    await load();
  }

  async function addPairing(sideRecipeId: string) {
    setPairingBusy(true);
    setError("");
    try {
      await api(`/api/v1/recipes/${params.id}/pairings`, {
        method: "POST",
        body: JSON.stringify({ sideRecipeId }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not link that side.");
    } finally {
      setPairingBusy(false);
    }
  }

  async function removePairing(sideRecipeId: string) {
    setPairingBusy(true);
    setError("");
    try {
      await api(`/api/v1/recipes/${params.id}/pairings`, {
        method: "DELETE",
        body: JSON.stringify({ sideRecipeId }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove that side.");
    } finally {
      setPairingBusy(false);
    }
  }

  if (!recipe) {
    return <p>{error || "Loading recipe…"}</p>;
  }

  const servings = requestedServings ?? recipe.servings;

  return (
    <article className="stack">
      <div className="meal-photo" style={{ background: recipe.imageTone, height: 200 }} />
      <h1>{recipe.title}</h1>
      <p>{recipe.summary}</p>
      {mealId && pickDate && recipe.status === "published" && (recipe.course ?? "main") === "main" ? (
        <div className="card plan-pick-banner no-print">
          <p>
            Use this recipe for <strong>{formatDay(pickDate)}</strong>?
          </p>
          <div className="row">
            <button className="btn" type="button" disabled={using} onClick={useForPlan}>
              {using ? "Adding…" : "Use this dinner"}
            </button>
            <Link className="text-btn" href={`/plan?focus=${pickDate}`}>
              Back to plan
            </Link>
          </div>
        </div>
      ) : null}
      <p className="muted">
        {courseLabel(recipe.course)} · Serves {servings} · {recipe.prepMinutes + recipe.cookMinutes} minutes ·{" "}
        {difficultyLabel(recipe.difficulty)}
        {average ? ` · ${average.toFixed(1)} stars` : ""}
      </p>
      {needsAdvancePrep(recipe) ? (
        <p>
          {`Prep ahead${recipe.advancePrepHours ? ` (${recipe.advancePrepHours} hours)` : ""}: `}
          {recipe.advancePrepNote ?? "This recipe needs prep before cooking day."}
        </p>
      ) : null}
      {recipe.sourceUrl ? (
        <p>
          Adapted from{" "}
          <a href={recipe.sourceUrl} target="_blank" rel="noreferrer">
            {recipe.sourceName ?? recipe.sourceUrl}
          </a>
        </p>
      ) : null}
      {recipe.status !== "published" ? (
        <p>This recipe is {recipe.status.replace("_", " ")} and is not in public plans yet.</p>
      ) : null}
      <div className="card">
        <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ margin: 0 }}>Ingredients</h2>
          <div className="row no-print">
            <button
              type="button"
              className={`chip ${unitSystem === "metric" ? "on" : ""}`}
              onClick={() => saveUnitSystem("metric")}
            >
              Metric
            </button>
            <button
              type="button"
              className={`chip ${unitSystem === "imperial" ? "on" : ""}`}
              onClick={() => saveUnitSystem("imperial")}
            >
              Imperial
            </button>
          </div>
        </div>
        <ul>
          {recipe.ingredients.map((item) => (
            <li key={item.name}>
              {formatStoredMeasure(scaledQuantity(item.quantity, recipe.servings, servings), item.unit, unitSystem)}{" "}
              {item.name}
            </li>
          ))}
        </ul>
      </div>
      <div className="card">
        <h2>Steps</h2>
        <ol>
          {recipe.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </div>
      <RecipePairs
        recipe={recipe}
        pairedSides={pairedSides}
        pairedMains={pairedMains}
        sideChoices={sideChoices}
        canSuggest={canSuggestPairing}
        canRemoveIds={canRemoveIds}
        servings={servings}
        disabled={pairingBusy}
        onAdd={addPairing}
        onRemove={removePairing}
      />
      <div className="row no-print">
        <Link className="btn ghost" href={printRecipeHref(recipe.id, requestedServings, unitSystem)}>
          Print recipe
        </Link>
      </div>
      {recipe.status === "published" ? (
        <div className="card stack no-print">
          <h2>Rating</h2>
          <div className="row">
            {[1, 2, 3, 4, 5].map((value) => (
              <button
                key={value}
                type="button"
                className={`chip ${stars === value ? "on" : ""}`}
                onClick={() => setStars(value)}
              >
                {value}
              </button>
            ))}
          </div>
          <button className="btn secondary" type="button" onClick={saveRating}>
            Save rating
          </button>
          <h2>Comments</h2>
          {comments.length === 0 ? <p className="muted">No comments yet.</p> : null}
          {comments.map((item) => (
            <div key={item.id}>
              <p>{item.body}</p>
              <button
                className="btn ghost"
                type="button"
                onClick={() => api(`/api/v1/comments/${item.id}/report`, { method: "POST" })}
              >
                Report
              </button>
            </div>
          ))}
          <form className="stack" onSubmit={saveComment}>
            <label className="field">
              Add a comment
              <textarea value={comment} onChange={(event) => setComment(event.target.value)} />
            </label>
            <button className="btn" type="submit">
              Post comment
            </button>
          </form>
        </div>
      ) : null}
      {error ? <p style={{ color: "var(--red)" }}>{error}</p> : null}
    </article>
  );
}

export default function RecipePage() {
  return (
    <Suspense fallback={<p>Loading recipe…</p>}>
      <RecipeView />
    </Suspense>
  );
}
