"use client";

import { useState } from "react";
import { Popover } from "@/components/Popover";
import { CALENDAR_OPTIONS, openCalendarEvents, type CalendarEvent } from "@/lib/calendar";
import type { CalendarProvider } from "@/lib/types";

export function AddToCalendar({
  event,
  events,
  preference,
}: {
  event?: CalendarEvent;
  events?: CalendarEvent[];
  preference: CalendarProvider | null;
}) {
  const [open, setOpen] = useState(false);
  const calendarEvents = events ?? (event ? [event] : []);
  const hasPrep = calendarEvents.length > 1;

  function add(provider: CalendarProvider) {
    openCalendarEvents(provider, calendarEvents);
    setOpen(false);
  }

  return (
    <div className="popover-wrap">
      <button
        className="icon-btn"
        type="button"
        aria-label={hasPrep ? "Add meal and prep reminder to calendar" : "Add to calendar"}
        aria-expanded={preference ? undefined : open}
        onClick={() => {
          if (preference) {
            add(preference);
            return;
          }
          setOpen((value) => !value);
        }}
      >
        <CalendarIcon />
      </button>
      <Popover open={open && !preference} onClose={() => setOpen(false)}>
        <p className="popover-title">{hasPrep ? "Add meal and prep reminder" : "Add to calendar"}</p>
        {CALENDAR_OPTIONS.map((option) => (
          <button key={option.id} className="popover-item" type="button" onClick={() => add(option.id)}>
            {option.label}
          </button>
        ))}
      </Popover>
    </div>
  );
}

function CalendarIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <rect x="2" y="3.5" width="12" height="10.5" rx="2" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path d="M2 6.5h12" stroke="currentColor" strokeWidth="1.4" />
      <path d="M5.2 2v3M10.8 2v3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}
