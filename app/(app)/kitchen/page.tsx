"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client";
import { PANTRY_MEAL_ITEMS, PANTRY_STAPLES } from "@/lib/pantry";
import { normalizeName } from "@/lib/units";
import type { PantryItem } from "@/lib/types";

export default function KitchenPage() {
  const [pantry, setPantry] = useState<PantryItem[]>([]);
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  const pantryNames = useMemo(() => new Set(pantry.map((item) => normalizeName(item.name))), [pantry]);
  const extraItems = pantry.filter((item) => {
    const itemName = normalizeName(item.name);
    return !PANTRY_STAPLES.includes(itemName) && !PANTRY_MEAL_ITEMS.includes(itemName);
  });

  useEffect(() => {
    api<{ items: PantryItem[] }>("/api/v1/pantry")
      .then((pantryData) => setPantry(pantryData.items))
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load the pantry."));
  }, []);

  async function addItem(itemName: string) {
    const trimmed = itemName.trim();
    if (!trimmed) return;
    setError("");
    try {
      const data = await api<{ items: PantryItem[] }>("/api/v1/pantry", {
        method: "POST",
        body: JSON.stringify({ name: trimmed }),
      });
      setPantry(data.items);
      setName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add that item.");
    }
  }

  async function removeItem(item: PantryItem) {
    setError("");
    try {
      const data = await api<{ items: PantryItem[] }>("/api/v1/pantry", {
        method: "DELETE",
        body: JSON.stringify({ id: item.id }),
      });
      setPantry(data.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove that item.");
    }
  }

  async function toggleNamed(itemName: string) {
    const existing = pantry.find((item) => normalizeName(item.name) === itemName);
    if (existing) await removeItem(existing);
    else await addItem(itemName);
  }

  async function addNamedItem(event: FormEvent) {
    event.preventDefault();
    await addItem(name);
  }

  return (
    <div className="stack">
      <div className="page-head">
        <h1>Kitchen</h1>
        <Link className="more-btn" href="/preferences" aria-label="Preferences and more settings">
          …
        </Link>
      </div>
      <p className="muted">
        Tap what you already have. Meal items make matching dinners more likely, and a new plan includes at least
        one of each. Those items stay on the grocery list, checked, so you can uncheck them if you need more.
      </p>
      <div className="card stack">
        <div>
          <h2 className="kitchen-label">Meals to use up</h2>
          <div className="row">
            {PANTRY_MEAL_ITEMS.map((item) => (
              <button
                key={item}
                type="button"
                className={`chip ${pantryNames.has(item) ? "on" : ""}`}
                onClick={() => toggleNamed(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
        <div>
          <h2 className="kitchen-label">Usual staples</h2>
          <div className="row">
            {PANTRY_STAPLES.map((staple) => (
              <button
                key={staple}
                type="button"
                className={`chip ${pantryNames.has(staple) ? "on" : ""}`}
                onClick={() => toggleNamed(staple)}
              >
                {staple}
              </button>
            ))}
          </div>
        </div>
        <form className="pantry-add" onSubmit={addNamedItem}>
          <label className="field">
            Something else
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Soy sauce, foil…"
            />
          </label>
          <button className="btn secondary" type="submit" disabled={!name.trim()}>
            Add
          </button>
        </form>
        {extraItems.length > 0 ? (
          <div className="stack">
            {extraItems.map((item) => (
              <div key={item.id} className="pantry-row">
                <span>{item.name}</span>
                <button className="text-btn" type="button" onClick={() => removeItem(item)}>
                  Remove
                </button>
              </div>
            ))}
          </div>
        ) : null}
      </div>
      {error ? <p style={{ color: "var(--red)" }}>{error}</p> : null}
    </div>
  );
}
