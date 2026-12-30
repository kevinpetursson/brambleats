"use client";

import { useState } from "react";
import Link from "next/link";
import { Popover } from "@/components/Popover";
import { recipeHref } from "@/lib/recipe-servings";
import { MEAL_SIDES_MAX, type Recipe } from "@/lib/types";

export function MealSide({
  sides,
  catalog,
  servings,
  disabled,
  onAdd,
  onSuggestAdd,
  onReplace,
  onShuffle,
  onRemove,
}: {
  sides: Recipe[];
  catalog: Recipe[];
  servings?: number;
  disabled?: boolean;
  onAdd: (sideRecipeId: string) => void;
  onSuggestAdd: () => void;
  onReplace: (currentSideId: string, nextSideId: string) => void;
  onShuffle: (sideRecipeId: string) => void;
  onRemove: (sideRecipeId: string) => void;
}) {
  const [openId, setOpenId] = useState<string | "add" | null>(null);
  const selectedIds = new Set(sides.map((side) => side.id));
  const available = catalog.filter((recipe) => !selectedIds.has(recipe.id));

  return (
    <div className="meal-sides">
      <div className="muted">{sides.length === 1 ? "Side" : "Sides"}</div>
      {sides.length === 0 ? <p className="muted">No sides tonight</p> : null}
      {sides.map((side) => (
        <div key={side.id} className="meal-side">
          <Link href={recipeHref(side.id, servings)}>{side.title}</Link>
          <div className="row meal-side-actions">
            <div className="popover-wrap">
              <button
                className="text-btn"
                type="button"
                disabled={disabled}
                aria-expanded={openId === side.id}
                onClick={() => setOpenId((value) => (value === side.id ? null : side.id))}
              >
                Change
              </button>
              <Popover open={openId === side.id} align="right" onClose={() => setOpenId(null)}>
                <p className="popover-title">Change side</p>
                <button
                  className="popover-item"
                  type="button"
                  onClick={() => {
                    onShuffle(side.id);
                    setOpenId(null);
                  }}
                >
                  Try another side
                </button>
                {available.map((recipe) => (
                  <button
                    key={recipe.id}
                    className="popover-item"
                    type="button"
                    onClick={() => {
                      onReplace(side.id, recipe.id);
                      setOpenId(null);
                    }}
                  >
                    {recipe.title}
                  </button>
                ))}
              </Popover>
            </div>
            <button
              className="text-btn"
              type="button"
              disabled={disabled}
              onClick={() => onRemove(side.id)}
            >
              Remove
            </button>
          </div>
        </div>
      ))}
      {sides.length < MEAL_SIDES_MAX ? (
        <div className="popover-wrap">
          <button
            className="text-btn"
            type="button"
            disabled={disabled}
            aria-expanded={openId === "add"}
            onClick={() => setOpenId((value) => (value === "add" ? null : "add"))}
          >
            Add a side
          </button>
          <Popover open={openId === "add"} align="left" onClose={() => setOpenId(null)}>
            <p className="popover-title">Add a side</p>
            <button
              className="popover-item"
              type="button"
              onClick={() => {
                onSuggestAdd();
                setOpenId(null);
              }}
            >
              Suggest a side
            </button>
            {available.map((recipe) => (
              <button
                key={recipe.id}
                className="popover-item"
                type="button"
                onClick={() => {
                  onAdd(recipe.id);
                  setOpenId(null);
                }}
              >
                {recipe.title}
              </button>
            ))}
          </Popover>
        </div>
      ) : (
        <p className="muted">This meal already has {MEAL_SIDES_MAX} sides.</p>
      )}
    </div>
  );
}
