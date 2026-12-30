"use client";

import { useState } from "react";
import Link from "next/link";
import { Popover } from "@/components/Popover";
import { recipeHref } from "@/lib/recipe-servings";
import { RECIPE_PAIRINGS_MAX, type Recipe } from "@/lib/types";

export function RecipePairs({
  recipe,
  pairedSides,
  pairedMains,
  sideChoices,
  canSuggest,
  canRemoveIds,
  servings,
  disabled,
  onAdd,
  onRemove,
}: {
  recipe: Recipe;
  pairedSides: Recipe[];
  pairedMains: Recipe[];
  sideChoices: Recipe[];
  canSuggest: boolean;
  canRemoveIds: string[];
  servings?: number;
  disabled?: boolean;
  onAdd: (sideRecipeId: string) => void;
  onRemove: (sideRecipeId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const isMain = (recipe.course ?? "main") === "main";
  const selected = new Set(pairedSides.map((side) => side.id));
  const available = sideChoices.filter((side) => !selected.has(side.id));
  const removable = new Set(canRemoveIds);

  if (!isMain && pairedMains.length === 0) return null;

  return (
    <div className="card stack recipe-pairs">
      {isMain ? (
        <>
          <h2>Pairs well with</h2>
          {pairedSides.length === 0 ? (
            <p className="muted">No sides linked yet. Any home cook can suggest one.</p>
          ) : (
            <ul className="recipe-pair-list">
              {pairedSides.map((side) => (
                <li key={side.id}>
                  <Link href={recipeHref(side.id, servings)}>{side.title}</Link>
                  {removable.has(side.id) ? (
                    <button
                      className="text-btn"
                      type="button"
                      disabled={disabled}
                      onClick={() => onRemove(side.id)}
                    >
                      Remove
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
          {canSuggest && pairedSides.length < RECIPE_PAIRINGS_MAX ? (
            <div className="popover-wrap">
              <button
                className="text-btn"
                type="button"
                disabled={disabled}
                aria-expanded={open}
                onClick={() => setOpen((value) => !value)}
              >
                Suggest a side
              </button>
              <Popover open={open} align="left" onClose={() => setOpen(false)}>
                <p className="popover-title">Pairs well with</p>
                {available.length === 0 ? <p className="muted popover-empty">Every side is already linked.</p> : null}
                {available.map((side) => (
                  <button
                    key={side.id}
                    className="popover-item"
                    type="button"
                    onClick={() => {
                      onAdd(side.id);
                      setOpen(false);
                    }}
                  >
                    {side.title}
                  </button>
                ))}
              </Popover>
            </div>
          ) : null}
        </>
      ) : (
        <>
          <h2>Often served with</h2>
          <ul className="recipe-pair-list">
            {pairedMains.map((main) => (
              <li key={main.id}>
                <Link href={recipeHref(main.id, servings)}>{main.title}</Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
