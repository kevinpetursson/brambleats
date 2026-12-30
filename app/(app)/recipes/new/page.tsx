"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { RECIPE_PAIRINGS_MAX, type Recipe, type RecipeCourse, type RecipeDifficulty } from "@/lib/types";

const COURSES: { id: RecipeCourse; label: string }[] = [
  { id: "main", label: "Main course" },
  { id: "side", label: "Side dish" },
  { id: "breakfast", label: "Breakfast" },
  { id: "lunch", label: "Lunch" },
  { id: "dessert", label: "Dessert" },
];

export default function NewRecipePage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [sourceName, setSourceName] = useState("");
  const [ingredientsText, setIngredientsText] = useState("");
  const [stepsText, setStepsText] = useState("");
  const [course, setCourse] = useState<RecipeCourse>("main");
  const [difficulty, setDifficulty] = useState<RecipeDifficulty>("easy");
  const [advancePrepHours, setAdvancePrepHours] = useState("0");
  const [advancePrepNote, setAdvancePrepNote] = useState("");
  const [error, setError] = useState("");
  const [sides, setSides] = useState<Recipe[]>([]);
  const [pairedSideIds, setPairedSideIds] = useState<string[]>([]);

  useEffect(() => {
    api<{ recipes: Recipe[] }>("/api/v1/recipes")
      .then((data) => {
        setSides(data.recipes.filter((recipe) => recipe.course === "side" && recipe.status === "published"));
      })
      .catch(() => undefined);
  }, []);

  function toggleSide(sideId: string) {
    setPairedSideIds((current) => {
      if (current.includes(sideId)) return current.filter((id) => id !== sideId);
      if (current.length >= RECIPE_PAIRINGS_MAX) return current;
      return [...current, sideId];
    });
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      const data = await api<{ recipe: Recipe }>("/api/v1/recipes", {
        method: "POST",
        body: JSON.stringify({
          title,
          summary,
          sourceUrl,
          sourceName,
          ingredientsText,
          stepsText,
          course,
          difficulty,
          advancePrepHours: Number(advancePrepHours),
          advancePrepNote,
          pairedSideIds: course === "main" ? pairedSideIds : [],
        }),
      });
      router.push(`/recipes/${data.recipe.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit the recipe.");
    }
  }

  return (
    <form className="stack" onSubmit={onSubmit}>
      <h1>Submit a recipe</h1>
      <p className="muted">
        A recipe reviewer checks it before it can appear in public plans. Enter ingredients with any units, such
        as 2 cups milk or 1 lb chicken. We store them in metric.
      </p>
      <div className="card">
        <label className="field">
          Title
          <input value={title} onChange={(event) => setTitle(event.target.value)} required />
        </label>
        <label className="field">
          Summary
          <input value={summary} onChange={(event) => setSummary(event.target.value)} required />
        </label>
        <label className="field">
          Course
          <select value={course} onChange={(event) => setCourse(event.target.value as RecipeCourse)}>
            {COURSES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Difficulty
          <select value={difficulty} onChange={(event) => setDifficulty(event.target.value as RecipeDifficulty)}>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </label>
        <label className="field">
          Hours of advance prep, if needed
          <input
            inputMode="numeric"
            value={advancePrepHours}
            onChange={(event) => setAdvancePrepHours(event.target.value)}
          />
        </label>
        <label className="field">
          Advance prep note
          <input
            value={advancePrepNote}
            onChange={(event) => setAdvancePrepNote(event.target.value)}
            placeholder="Marinate overnight"
          />
        </label>
        <label className="field">
          Source name, if adapted
          <input value={sourceName} onChange={(event) => setSourceName(event.target.value)} />
        </label>
        <label className="field">
          Source link, if adapted
          <input value={sourceUrl} onChange={(event) => setSourceUrl(event.target.value)} />
        </label>
        <label className="field">
          Ingredients, one per line
          <textarea
            rows={6}
            value={ingredientsText}
            onChange={(event) => setIngredientsText(event.target.value)}
            placeholder={"400 g pasta\n2 cups milk\n1 lb chicken thighs"}
          />
        </label>
        <label className="field">
          Steps, one per line
          <textarea rows={6} value={stepsText} onChange={(event) => setStepsText(event.target.value)} />
        </label>
        {course === "main" && sides.length > 0 ? (
          <fieldset className="recipe-pair-picks">
            <legend>Pairs well with, if you already know</legend>
            <p className="muted">You can add more sides later. Any home cook can suggest them.</p>
            {sides.map((side) => (
              <label key={side.id} className="recipe-pair-pick">
                <input
                  type="checkbox"
                  checked={pairedSideIds.includes(side.id)}
                  onChange={() => toggleSide(side.id)}
                />
                {side.title}
              </label>
            ))}
          </fieldset>
        ) : null}
      </div>
      {error ? <p style={{ color: "var(--red)" }}>{error}</p> : null}
      <button className="btn" type="submit">
        Send for review
      </button>
    </form>
  );
}
