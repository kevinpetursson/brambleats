"use client";

import { useState } from "react";
import { Popover } from "@/components/Popover";
import { MEAL_SERVINGS_MAX } from "@/lib/types";

const SERVING_CHOICES = Array.from({ length: MEAL_SERVINGS_MAX }, (_, index) => index + 1);

export function MealServings({
  servings,
  disabled,
  onChange,
}: {
  servings: number;
  disabled?: boolean;
  onChange: (servings: number) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="popover-wrap">
      <button
        className="servings-btn"
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-label={`Make ${servings} servings`}
        onClick={() => setOpen((value) => !value)}
      >
        for <span>{servings}</span>
      </button>
      <Popover open={open} align="right" onClose={() => setOpen(false)}>
        <p className="popover-title">Servings this recipe will make</p>
        <div className="servings-grid">
          {SERVING_CHOICES.map((count) => (
            <button
              key={count}
              className={`servings-choice ${count === servings ? "on" : ""}`}
              type="button"
              onClick={() => {
                if (count !== servings) onChange(count);
                setOpen(false);
              }}
            >
              {count}
            </button>
          ))}
        </div>
      </Popover>
    </div>
  );
}
