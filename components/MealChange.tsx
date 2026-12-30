"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { Popover } from "@/components/Popover";
import { MEAL_CUSTOM_TITLE_MAX } from "@/lib/types";

const QUICK_NOTES = ["Eat out", "Takeout", "Eating at a friend's"];

export function MealChange({
  mealId,
  customTitle,
  previousTitle,
  disabled,
  onDifferent,
  onCustom,
  onUndo,
}: {
  mealId: string;
  customTitle?: string | null;
  previousTitle?: string | null;
  disabled?: boolean;
  onDifferent: () => void;
  onCustom: (customTitle: string) => void;
  onUndo?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"menu" | "custom">("menu");
  const [value, setValue] = useState(customTitle ?? "");

  function close() {
    setOpen(false);
    setMode("menu");
  }

  function save(next: string) {
    const title = next.replace(/\s+/g, " ").trim();
    if (!title) return;
    onCustom(title);
    close();
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    save(value);
  }

  return (
    <div className="popover-wrap meal-change">
      <button
        className="text-btn"
        type="button"
        disabled={disabled}
        aria-expanded={open}
        onClick={() => {
          setValue(customTitle ?? "");
          setMode("menu");
          setOpen((current) => !current);
        }}
      >
        Change it up
      </button>
      <Popover open={open} align="right" onClose={close}>
        {mode === "menu" ? (
          <>
            <p className="popover-title">Change this night</p>
            <button
              className="popover-item"
              type="button"
              onClick={() => {
                onDifferent();
                close();
              }}
            >
              Something different
            </button>
            <Link className="popover-item" href={`/recipes?meal=${mealId}`} onClick={close}>
              Choose a recipe
            </Link>
            <button
              className="popover-item"
              type="button"
              onClick={() => {
                setValue(customTitle ?? "");
                setMode("custom");
              }}
            >
              Not cooking
            </button>
            {previousTitle && onUndo ? (
              <>
                <div className="popover-rule" aria-hidden />
                <button
                  className="popover-item"
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    onUndo();
                    close();
                  }}
                >
                  Back to {previousTitle}
                </button>
              </>
            ) : null}
          </>
        ) : (
          <div className="custom-night-popover">
            <p className="popover-title">Not cooking at home</p>
            <div className="custom-night-quick">
              {QUICK_NOTES.map((note) => (
                <button key={note} className="popover-item" type="button" onClick={() => save(note)}>
                  {note}
                </button>
              ))}
            </div>
            <form className="custom-night-form" onSubmit={submit}>
              <label className="field">
                Your own words
                <input
                  value={value}
                  maxLength={MEAL_CUSTOM_TITLE_MAX}
                  placeholder="Eating at Rogers place"
                  onChange={(event) => setValue(event.target.value)}
                />
              </label>
              <div className="custom-night-actions">
                <button className="text-btn" type="button" onClick={() => setMode("menu")}>
                  Back
                </button>
                <button className="btn small" type="submit" disabled={!value.trim()}>
                  Save
                </button>
              </div>
            </form>
          </div>
        )}
      </Popover>
    </div>
  );
}
