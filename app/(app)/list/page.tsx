"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client";
import { formatGroceryItem, groupGroceryItems } from "@/lib/grocery";
import type { GroceryArrangement, GroceryItem, GroceryList, Preferences, Store, StoreLocation } from "@/lib/types";

const ARRANGEMENTS: { id: GroceryArrangement; label: string }[] = [
  { id: "category", label: "Category" },
  { id: "aisle", label: "Store aisle" },
  { id: "recipe", label: "Recipe" },
  { id: "az", label: "A to Z" },
];

export default function ListPage() {
  const [list, setList] = useState<GroceryList | null>(null);
  const [preferences, setPreferences] = useState<Preferences | null>(null);
  const [stores, setStores] = useState<Store[]>([]);
  const [locations, setLocations] = useState<StoreLocation[]>([]);
  const [error, setError] = useState("");
  const [extraName, setExtraName] = useState("");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    api<{
      list: GroceryList | null;
      preferences: Preferences;
      stores: Store[];
      locations: StoreLocation[];
    }>("/api/v1/grocery")
      .then((data) => {
        setList(data.list);
        setPreferences(data.preferences);
        setStores(data.stores);
        setLocations(data.locations);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load the list."));
  }, []);

  const groups = useMemo(
    () => (list ? groupGroceryItems(list.items, list.arrangement) : []),
    [list],
  );

  async function updateArrangement(arrangement: GroceryArrangement) {
    setError("");
    try {
      const data = await api<{ list: GroceryList; preferences: Preferences }>("/api/v1/grocery", {
        method: "PUT",
        body: JSON.stringify({ arrangement }),
      });
      setList(data.list);
      setPreferences(data.preferences);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not rearrange the list.");
    }
  }

  async function updateStore(locationId: string) {
    const location = locations.find((item) => item.id === locationId);
    const data = await api<{ list: GroceryList; preferences: Preferences }>("/api/v1/grocery", {
      method: "PUT",
      body: JSON.stringify({
        selectedLocationId: locationId,
        selectedStoreId: location?.storeId ?? null,
      }),
    });
    setList(data.list);
    setPreferences(data.preferences);
  }

  async function patchItem(id: string, body: { checked?: boolean; packages?: number; resetQuantity?: boolean }) {
    const data = await api<{ list: GroceryList }>(`/api/v1/grocery/items/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    });
    setList(data.list);
  }

  async function toggle(id: string, checked: boolean) {
    await patchItem(id, { checked });
  }

  async function changePackages(item: GroceryItem, packages: number) {
    if (packages < 1) return;
    await patchItem(item.id, { packages });
  }

  async function addExtra(event: FormEvent) {
    event.preventDefault();
    const name = extraName.trim();
    if (!name) return;
    setAdding(true);
    setError("");
    try {
      const data = await api<{ list: GroceryList }>("/api/v1/grocery/items", {
        method: "POST",
        body: JSON.stringify({ name }),
      });
      setList(data.list);
      setExtraName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add that item.");
    } finally {
      setAdding(false);
    }
  }

  async function removeExtra(id: string) {
    setError("");
    try {
      const data = await api<{ list: GroceryList }>(`/api/v1/grocery/items/${id}`, {
        method: "DELETE",
      });
      setList(data.list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove that item.");
    }
  }

  return (
    <div className="stack">
      <div className="row" style={{ justifyContent: "space-between", alignItems: "center" }}>
        <h1 style={{ margin: 0 }}>Grocery list</h1>
        <Link className="btn ghost" href="/plan">
          Back to meal plan
        </Link>
      </div>
      {!list ? (
        <div className="card">
          <p>Generate a meal plan first, then the list will gather quantities, pantry amounts, and package sizes.</p>
          <Link className="btn" href="/plan">
            Go to plan
          </Link>
        </div>
      ) : (
        <>
          <div className="card stack no-print">
            <div className="row">
              {ARRANGEMENTS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`chip ${list.arrangement === item.id ? "on" : ""}`}
                  onClick={() => updateArrangement(item.id)}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <label className="field">
              Store location
              <select
                value={preferences?.selectedLocationId ?? ""}
                onChange={(event) => updateStore(event.target.value)}
              >
                {locations.map((location) => {
                  const store = stores.find((item) => item.id === location.storeId);
                  return (
                    <option key={location.id} value={location.id}>
                      {location.label}
                      {store?.status !== "validated" ? " (awaiting aisle review)" : ""}
                    </option>
                  );
                })}
              </select>
            </label>
            <form className="grocery-add" onSubmit={addExtra}>
              <label className="field">
                Add an item that is not on a recipe
                <input
                  value={extraName}
                  onChange={(event) => setExtraName(event.target.value)}
                  placeholder="Milk, foil, coffee…"
                />
              </label>
              <button className="btn" disabled={adding || !extraName.trim()} type="submit">
                Add item
              </button>
            </form>
            <Link className="btn ghost" href="/print/list">
              Print checkbox list
            </Link>
          </div>
          {groups.map(([group, items]) => (
            <section key={group} className="card">
              <h2>{group}</h2>
              {items.map((item) => {
                const haveHome = Boolean(item.haveAtHome && !item.buyAnyway);
                const packages = item.packages ?? 1;
                return (
                  <div key={item.id} className={`check-row ${haveHome ? "have-home" : ""}`}>
                    <label className="check-row-main">
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={(event) => toggle(item.id, event.target.checked)}
                      />
                      <span>
                        <strong style={{ textDecoration: item.checked ? "line-through" : "none" }}>
                          {item.displayQuantity}
                        </strong>
                        {item.pantryNote ? <div className="muted">{item.pantryNote}</div> : null}
                        {item.recipeNeedChanged ? (
                          <div className="grocery-need">
                            Recipes now need{" "}
                            {formatGroceryItem(item, item.computedPackages)}
                            .{" "}
                            <button
                              className="text-btn"
                              type="button"
                              onClick={() => patchItem(item.id, { resetQuantity: true })}
                            >
                              Use recipe amount
                            </button>
                          </div>
                        ) : null}
                      </span>
                    </label>
                    <div className="qty-stepper no-print">
                      <button
                        type="button"
                        aria-label={`Fewer ${item.name}`}
                        disabled={packages <= 1}
                        onClick={() => changePackages(item, packages - 1)}
                      >
                        −
                      </button>
                      <input
                        aria-label={`${item.name} quantity`}
                        inputMode="numeric"
                        value={packages}
                        onChange={(event) => {
                          const next = Number(event.target.value);
                          if (Number.isFinite(next) && next >= 1) changePackages(item, next);
                        }}
                      />
                      <button
                        type="button"
                        aria-label={`More ${item.name}`}
                        onClick={() => changePackages(item, packages + 1)}
                      >
                        +
                      </button>
                    </div>
                    {item.custom ? (
                      <button className="text-btn" type="button" onClick={() => removeExtra(item.id)}>
                        Remove
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </section>
          ))}
        </>
      )}
      {error ? <p style={{ color: "var(--red)" }}>{error}</p> : null}
    </div>
  );
}
