"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AddToCalendar } from "@/components/AddToCalendar";
import { MealChange } from "@/components/MealChange";
import { MealServings } from "@/components/MealServings";
import { MealSide } from "@/components/MealSide";
import { MiniCalendar } from "@/components/MiniCalendar";
import { MoveMeal } from "@/components/MoveMeal";
import { api } from "@/lib/client";
import { formatDay } from "@/lib/ids";
import { todayIso } from "@/lib/ids";
import { isCustomMeal, previousMealLabel } from "@/lib/planned-meal";
import { needsAdvancePrep, previousIsoDate } from "@/lib/recipe-browse";
import { recipeHref } from "@/lib/recipe-servings";
import type { CalendarProvider, MealPlan, Preferences, Recipe } from "@/lib/types";
import type { CalendarEvent } from "@/lib/calendar";

export default function PlanPage() {
  return (
    <Suspense fallback={<p>Loading your plan…</p>}>
      <PlanView />
    </Suspense>
  );
}

function PlanView() {
  const searchParams = useSearchParams();
  const focusDate = searchParams.get("focus");
  const [plan, setPlan] = useState<MealPlan | null>(null);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [calendarProvider, setCalendarProvider] = useState<CalendarProvider | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [monthDate, setMonthDate] = useState(`${todayIso().slice(0, 7)}-01`);

  const recipeMap = useMemo(() => new Map(recipes.map((recipe) => [recipe.id, recipe])), [recipes]);
  const sideRecipes = useMemo(
    () => recipes.filter((recipe) => recipe.course === "side" && recipe.status === "published"),
    [recipes],
  );
  const planDates = plan?.meals.map((meal) => meal.date) ?? [];

  async function load() {
    const data = await api<{ plan: MealPlan | null; recipes: Recipe[] }>("/api/v1/plans");
    setPlan(data.plan);
    setRecipes(data.recipes);
  }

  useEffect(() => {
    Promise.all([
      api<{ plan: MealPlan | null; recipes: Recipe[] }>("/api/v1/plans"),
      api<{ user: { preferences: Preferences | null } | null }>("/api/v1/me"),
    ])
      .then(([planData, me]) => {
        setPlan(planData.plan);
        setRecipes(planData.recipes);
        setCalendarProvider(me.user?.preferences?.calendarProvider ?? null);
        if (planData.plan?.startDate) {
          setMonthDate(`${(focusDate ?? planData.plan.startDate).slice(0, 7)}-01`);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load the plan."));
  }, [focusDate]);

  useEffect(() => {
    if (!focusDate || !plan) return;
    jumpToDate(focusDate);
  }, [focusDate, plan]);

  async function generate() {
    setBusy(true);
    setError("");
    try {
      const data = await api<{ plan: MealPlan }>("/api/v1/plans", { method: "POST" });
      setPlan(data.plan);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not make a plan.");
    } finally {
      setBusy(false);
    }
  }

  async function changeItUp(mealId: string) {
    setBusy(true);
    setError("");
    try {
      const data = await api<{ plan: MealPlan }>(`/api/v1/meals/${mealId}/decline`, {
        method: "POST",
        body: JSON.stringify({}),
      });
      setPlan(data.plan);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not change that meal.");
    } finally {
      setBusy(false);
    }
  }

  async function undoChange(mealId: string) {
    setBusy(true);
    setError("");
    try {
      const data = await api<{ plan: MealPlan }>(`/api/v1/meals/${mealId}/undo`, {
        method: "POST",
      });
      setPlan(data.plan);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not restore the earlier meal.");
    } finally {
      setBusy(false);
    }
  }

  async function moveMeal(mealId: string, targetMealId: string) {
    if (mealId === targetMealId) return;
    setBusy(true);
    setError("");
    try {
      const data = await api<{ plan: MealPlan }>(`/api/v1/meals/${mealId}/move`, {
        method: "POST",
        body: JSON.stringify({ targetMealId }),
      });
      setPlan(data.plan);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not move that meal.");
    } finally {
      setBusy(false);
    }
  }

  async function updateSide(
    mealId: string,
    body: {
      addSideRecipeId?: string;
      replaceSideRecipeId?: string;
      withSideRecipeId?: string;
      removeSideRecipeId?: string;
      shuffleSideRecipeId?: string;
      suggestAdd?: boolean;
    },
  ) {
    setBusy(true);
    setError("");
    try {
      const data = await api<{ plan: MealPlan }>(`/api/v1/meals/${mealId}/side`, {
        method: "PUT",
        body: JSON.stringify(body),
      });
      setPlan(data.plan);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update that side.");
    } finally {
      setBusy(false);
    }
  }

  async function setCustomNight(mealId: string, customTitle: string) {
    setBusy(true);
    setError("");
    try {
      const data = await api<{ plan: MealPlan }>(`/api/v1/meals/${mealId}`, {
        method: "PUT",
        body: JSON.stringify({ customTitle }),
      });
      setPlan(data.plan);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save that night.");
    } finally {
      setBusy(false);
    }
  }

  async function updateServings(mealId: string, servings: number) {
    setBusy(true);
    setError("");
    try {
      const data = await api<{ plan: MealPlan }>(`/api/v1/meals/${mealId}/servings`, {
        method: "PUT",
        body: JSON.stringify({ servings }),
      });
      setPlan(data.plan);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update servings.");
    } finally {
      setBusy(false);
    }
  }

  function jumpToDate(date: string) {
    document.getElementById(`meal-${date}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="stack">
      <div className="page-head">
        <h1>This week’s plan</h1>
        <div className="page-head-actions">
          {plan ? (
            <button
              className="btn secondary small"
              disabled={busy}
              onClick={generate}
              type="button"
              aria-label="Make a new plan"
            >
              New plan
            </button>
          ) : null}
          <Link className="btn ghost small" href="/plan/history" aria-label="Meal history">
            History
          </Link>
        </div>
      </div>
      {!plan ? (
        <div className="card stack">
          <p>No plan yet. Generate one from the starter recipes, then change any dinner you want to swap.</p>
          <button className="btn" disabled={busy} onClick={generate} type="button">
            Generate my plan
          </button>
        </div>
      ) : (
        <>
          <MiniCalendar
            compact
            monthDate={monthDate}
            highlightedDates={planDates}
            onSelectDate={jumpToDate}
            onMonthChange={setMonthDate}
          />
          {plan.meals.map((meal) => {
            const custom = isCustomMeal(meal);
            const recipe = custom ? undefined : recipeMap.get(meal.recipeId);
            const mealSides = custom
              ? []
              : (meal.sideRecipeIds ?? [])
                  .map((sideId) => recipeMap.get(sideId))
                  .filter((side): side is Recipe => Boolean(side));
            const previousMain = meal.previousMeals?.at(-1);
            const previousTitle = previousMain ? previousMealLabel(previousMain, recipeMap) : null;
            const calendarEvents = custom
              ? [
                  {
                    title: meal.customTitle ?? "Not cooking at home",
                    date: meal.date,
                    details: meal.customTitle ?? "Not cooking at home",
                  },
                ]
              : recipe
                ? mealCalendarEvents(recipe, meal.date, meal.servings, mealSides)
                : [];
            return (
              <article key={meal.id} id={`meal-${meal.date}`} className="card stack">
                <div
                  className="meal-photo"
                  style={{ background: custom ? "#cbb7a4" : (recipe?.imageTone ?? "#d9b08c") }}
                  aria-hidden
                />
                <div className="meal-meta">
                  <div className="muted">{formatDay(meal.date)}</div>
                  {calendarEvents.length > 0 ? (
                    <AddToCalendar preference={calendarProvider} events={calendarEvents} />
                  ) : null}
                  <MoveMeal
                    meal={meal}
                    meals={plan.meals}
                    disabled={busy}
                    onMove={(targetMealId) => moveMeal(meal.id, targetMealId)}
                  />
                </div>
                <div className="meal-title">
                  <div className="meal-title-main">
                    <h2>
                      {custom ? (
                        meal.customTitle
                      ) : recipe ? (
                        <Link href={recipeHref(recipe.id, meal.servings)}>{recipe.title}</Link>
                      ) : (
                        "Recipe"
                      )}
                    </h2>
                    {custom ? null : (
                      <MealServings
                        servings={meal.servings}
                        disabled={busy}
                        onChange={(servings) => updateServings(meal.id, servings)}
                      />
                    )}
                  </div>
                  <MealChange
                    mealId={meal.id}
                    customTitle={meal.customTitle}
                    previousTitle={previousTitle}
                    disabled={busy}
                    onDifferent={() => changeItUp(meal.id)}
                    onCustom={(customTitle) => setCustomNight(meal.id, customTitle)}
                    onUndo={() => undoChange(meal.id)}
                  />
                </div>
                {custom ? (
                  <p className="muted">Not cooking at home. This night stays off the grocery list.</p>
                ) : (
                  <>
                    <p className="muted">{recipe?.summary}</p>
                    {recipe && needsAdvancePrep(recipe) ? (
                      <p className="meal-prep">
                        Prep the day before: {recipe.advancePrepNote ?? "This meal needs advance prep."}
                      </p>
                    ) : null}
                    <MealSide
                      sides={mealSides}
                      catalog={sideRecipes}
                      servings={meal.servings}
                      disabled={busy}
                      onAdd={(sideRecipeId) => updateSide(meal.id, { addSideRecipeId: sideRecipeId })}
                      onSuggestAdd={() => updateSide(meal.id, { suggestAdd: true })}
                      onReplace={(currentSideId, nextSideId) =>
                        updateSide(meal.id, { replaceSideRecipeId: currentSideId, withSideRecipeId: nextSideId })
                      }
                      onShuffle={(sideRecipeId) => updateSide(meal.id, { shuffleSideRecipeId: sideRecipeId })}
                      onRemove={(sideRecipeId) => updateSide(meal.id, { removeSideRecipeId: sideRecipeId })}
                    />
                  </>
                )}
              </article>
            );
          })}
        </>
      )}
      {error ? <p style={{ color: "var(--red)" }}>{error}</p> : null}
    </div>
  );
}

function windowSafeOrigin() {
  return typeof window === "undefined" ? "" : window.location.origin;
}

function mealCalendarEvents(recipe: Recipe, date: string, servings: number, sides: Recipe[]): CalendarEvent[] {
  const recipeLink = `${windowSafeOrigin()}${recipeHref(recipe.id, servings)}`;
  const sideText = sides.length > 0 ? ` Sides: ${sides.map((side) => side.title).join(", ")}.` : "";
  const prepNote = needsAdvancePrep(recipe)
    ? ` Prep the day before: ${recipe.advancePrepNote ?? "This meal needs advance prep."}`
    : "";
  const mealEvent: CalendarEvent = {
    title: recipe.title,
    date,
    details: `${recipe.summary}${sideText}${prepNote} ${recipeLink}`,
    alarmDescription: needsAdvancePrep(recipe)
      ? `Prep tomorrow: ${recipe.advancePrepNote ?? recipe.title}`
      : undefined,
  };
  if (!needsAdvancePrep(recipe)) return [mealEvent];
  return [
    {
      title: `Prep for tomorrow: ${recipe.title}`,
      date: previousIsoDate(date),
      details: `${recipe.advancePrepNote ?? "Prep this meal ahead of time."} ${recipeLink}`,
    },
    mealEvent,
  ];
}
