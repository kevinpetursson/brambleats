"use client";

type MiniCalendarProps = {
  monthDate: string;
  highlightedDates: string[];
  selectedDate?: string | null;
  compact?: boolean;
  onSelectDate?: (date: string) => void;
  onMonthChange?: (monthDate: string) => void;
};

function monthStart(isoDate: string) {
  return `${isoDate.slice(0, 7)}-01`;
}

function shiftMonth(isoDate: string, delta: number) {
  const date = new Date(`${monthStart(isoDate)}T12:00:00`);
  date.setMonth(date.getMonth() + delta);
  return date.toISOString().slice(0, 10);
}

function daysInMonth(isoDate: string) {
  const date = new Date(`${monthStart(isoDate)}T12:00:00`);
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
}

function weekdayIndex(isoDate: string) {
  return new Date(`${isoDate}T12:00:00`).getDay();
}

export function MiniCalendar({
  monthDate,
  highlightedDates,
  selectedDate,
  compact = false,
  onSelectDate,
  onMonthChange,
}: MiniCalendarProps) {
  const start = monthStart(monthDate);
  const blanks = weekdayIndex(start);
  const total = daysInMonth(start);
  const highlight = new Set(highlightedDates);
  const label = new Date(`${start}T12:00:00`).toLocaleDateString("en-CA", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className={`mini-cal ${compact ? "compact" : ""}`}>
      <div className="mini-cal-head">
        {onMonthChange ? (
          <button
            className="btn ghost small"
            type="button"
            aria-label="Previous month"
            onClick={() => onMonthChange(shiftMonth(start, -1))}
          >
            ‹
          </button>
        ) : (
          <span />
        )}
        <strong>{label}</strong>
        {onMonthChange ? (
          <button
            className="btn ghost small"
            type="button"
            aria-label="Next month"
            onClick={() => onMonthChange(shiftMonth(start, 1))}
          >
            ›
          </button>
        ) : (
          <span />
        )}
      </div>
      <div className="mini-cal-grid">
        {["S", "M", "T", "W", "T", "F", "S"].map((day, index) => (
          <span key={`${day}-${index}`} className="mini-cal-dow">
            {day}
          </span>
        ))}
        {Array.from({ length: blanks }).map((_, index) => (
          <span key={`blank-${index}`} />
        ))}
        {Array.from({ length: total }).map((_, index) => {
          const day = String(index + 1).padStart(2, "0");
          const date = `${start.slice(0, 8)}${day}`;
          const on = highlight.has(date);
          const selected = selectedDate === date;
          return (
            <button
              key={date}
              type="button"
              className={`mini-cal-day ${on ? "on" : ""} ${selected ? "selected" : ""}`}
              onClick={() => onSelectDate?.(date)}
              disabled={!onSelectDate}
            >
              {index + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}
