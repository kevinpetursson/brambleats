"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { MiniCalendar } from "@/components/MiniCalendar";
import { api } from "@/lib/client";
import { formatDay, todayIso } from "@/lib/ids";
import { recipeHref } from "@/lib/recipe-servings";

type HistoryMeal = {
  date: string;
  recipeId: string;
  servings: number;
  title: string;
  summary: string;
  imageTone: string;
  custom?: boolean;
  sides: { recipeId: string; title: string }[];
};

export default function MealHistoryPage() {
  const [meals, setMeals] = useState<HistoryMeal[]>([]);
  const [monthDate, setMonthDate] = useState(`${todayIso().slice(0, 7)}-01`);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<{ meals: HistoryMeal[] }>("/api/v1/history")
      .then((data) => {
        setMeals(data.meals);
        const latest = data.meals.at(-1)?.date;
        if (latest) {
          setMonthDate(`${latest.slice(0, 7)}-01`);
          setSelectedDate(latest);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load meal history."));
  }, []);

  const highlighted = useMemo(() => meals.map((meal) => meal.date), [meals]);
  const selectedMeal = meals.find((meal) => meal.date === selectedDate) ?? null;
  const monthMeals = meals.filter((meal) => meal.date.startsWith(monthDate.slice(0, 7)));

  return (
    <div className="stack">
      <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
        <h1 style={{ margin: 0 }}>Meal history</h1>
        <Link className="btn ghost" href="/plan">
          Back to plan
        </Link>
      </div>
      <p className="muted">Scroll month to month to look back at earlier dinners.</p>
      {meals.length === 0 ? (
        <div className="card">
          <p>No past meals yet. Generate a plan and they will show up here.</p>
        </div>
      ) : (
        <>
          <MiniCalendar
            compact
            monthDate={monthDate}
            highlightedDates={highlighted}
            selectedDate={selectedDate}
            onMonthChange={setMonthDate}
            onSelectDate={setSelectedDate}
          />
          {selectedMeal ? (
            <article className="card stack">
              <div className="meal-photo" style={{ background: selectedMeal.imageTone }} aria-hidden />
              <div className="muted">{formatDay(selectedMeal.date)}</div>
              <div className="meal-title">
                <div className="meal-title-main">
                  <h2>
                    {selectedMeal.custom ? (
                      selectedMeal.title
                    ) : (
                      <Link href={recipeHref(selectedMeal.recipeId, selectedMeal.servings)}>{selectedMeal.title}</Link>
                    )}
                  </h2>
                  {selectedMeal.custom ? null : <span className="muted">for {selectedMeal.servings}</span>}
                </div>
              </div>
              <p className="muted">{selectedMeal.summary}</p>
              {selectedMeal.custom ? null : selectedMeal.sides?.length ? (
                <div className="meal-sides">
                  <div className="muted">{selectedMeal.sides.length === 1 ? "Side" : "Sides"}</div>
                  {selectedMeal.sides.map((side) => (
                    <div key={side.recipeId}>
                      <Link href={recipeHref(side.recipeId, selectedMeal.servings)}>{side.title}</Link>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="muted">No sides for this dinner.</p>
              )}
            </article>
          ) : (
            <p className="muted">Pick a highlighted day to see that meal.</p>
          )}
          <div className="card stack">
            <h2>This month</h2>
            {monthMeals.length === 0 ? <p className="muted">No meals in this month.</p> : null}
            {monthMeals.map((meal) => (
              <button
                key={meal.date}
                className="btn ghost"
                type="button"
                onClick={() => setSelectedDate(meal.date)}
              >
                {formatDay(meal.date)} · {meal.title}
                {meal.sides?.length ? ` with ${meal.sides.map((side) => side.title).join(", ")}` : ""}
              </button>
            ))}
          </div>
        </>
      )}
      {error ? <p style={{ color: "var(--red)" }}>{error}</p> : null}
    </div>
  );
}
