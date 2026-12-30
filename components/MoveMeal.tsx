"use client";

import { useState } from "react";
import { Popover } from "@/components/Popover";
import { formatDay } from "@/lib/ids";
import type { PlannedMeal } from "@/lib/types";

export function MoveMeal({
  meal,
  meals,
  disabled,
  onMove,
}: {
  meal: PlannedMeal;
  meals: PlannedMeal[];
  disabled?: boolean;
  onMove: (targetMealId: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const options = meals.filter((item) => item.id !== meal.id);

  return (
    <div className="popover-wrap">
      <button
        className="text-btn"
        type="button"
        disabled={disabled || options.length === 0}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        Move
      </button>
      <Popover open={open} align="right" onClose={() => setOpen(false)}>
        <p className="popover-title">Move to another day</p>
        {options.map((option) => (
          <button
            key={option.id}
            className="popover-item"
            type="button"
            onClick={() => {
              onMove(option.id);
              setOpen(false);
            }}
          >
            {formatDay(option.date)}
          </button>
        ))}
      </Popover>
    </div>
  );
}
