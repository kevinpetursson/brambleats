"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import type { Preferences } from "@/lib/types";

export default function SetupPage() {
  const router = useRouter();
  const [likes, setLikes] = useState<string[]>([]);
  const [restrictions, setRestrictions] = useState<string[]>([]);
  const [likeOptions, setLikeOptions] = useState<string[]>([]);
  const [restrictionOptions, setRestrictionOptions] = useState<string[]>([]);
  const [householdSize, setHouseholdSize] = useState(4);
  const [planDays, setPlanDays] = useState(7);
  const [dislikes, setDislikes] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api<{ likes: string[]; restrictions: string[] }>("/api/v1/bootstrap").then((data) => {
      setLikeOptions(data.likes);
      setRestrictionOptions(data.restrictions);
    });
    api<{ user: { preferences: Preferences | null } | null }>("/api/v1/me").then((data) => {
      const prefs = data.user?.preferences;
      if (!prefs) return;
      setHouseholdSize(prefs.householdSize);
      setPlanDays(prefs.planDays);
      setLikes(prefs.likes);
      setRestrictions(prefs.restrictions);
      setDislikes(prefs.dislikes.join(", "));
    });
  }, []);

  function toggle(list: string[], value: string, setter: (next: string[]) => void) {
    setter(list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      await api("/api/v1/preferences", {
        method: "PUT",
        body: JSON.stringify({
          householdSize,
          planDays,
          likes,
          restrictions,
          dislikes: dislikes
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean),
        }),
      });
      router.replace("/plan");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save setup.");
    }
  }

  return (
    <form className="stack" onSubmit={onSubmit}>
      <h1>A short setup</h1>
      <p className="muted">Just enough to make the first plan. Pantry can wait in Kitchen.</p>
      <div className="card">
        <label className="field">
          Household size
          <input
            type="number"
            min={1}
            max={12}
            value={householdSize}
            onChange={(event) => setHouseholdSize(Number(event.target.value))}
          />
        </label>
        <label className="field">
          Days to plan
          <input
            type="number"
            min={1}
            max={31}
            value={planDays}
            onChange={(event) => setPlanDays(Number(event.target.value))}
          />
        </label>
      </div>
      <div className="card stack">
        <strong>Likes</strong>
        <div className="row">
          {likeOptions.map((option) => (
            <button
              key={option}
              type="button"
              className={`chip ${likes.includes(option) ? "on" : ""}`}
              onClick={() => toggle(likes, option, setLikes)}
            >
              {option}
            </button>
          ))}
        </div>
        <label className="field">
          Dislikes, separated by commas
          <input value={dislikes} onChange={(event) => setDislikes(event.target.value)} />
        </label>
        <strong>Restrictions</strong>
        <div className="row">
          {restrictionOptions.map((option) => (
            <button
              key={option}
              type="button"
              className={`chip ${restrictions.includes(option) ? "on" : ""}`}
              onClick={() => toggle(restrictions, option, setRestrictions)}
            >
              {option}
            </button>
          ))}
        </div>
      </div>
      {error ? <p style={{ color: "var(--red)" }}>{error}</p> : null}
      <button className="btn" type="submit">
        Save and see my plan
      </button>
    </form>
  );
}
