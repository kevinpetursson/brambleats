import type { CalendarProvider } from "@/lib/types";

export const CALENDAR_OPTIONS: { id: CalendarProvider; label: string }[] = [
  { id: "google", label: "Google Calendar" },
  { id: "apple", label: "Apple Calendar" },
  { id: "outlook", label: "Outlook" },
  { id: "yahoo", label: "Yahoo Calendar" },
  { id: "ics", label: "Download calendar file" },
];

export type CalendarEvent = {
  title: string;
  date: string;
  details: string;
  alarmDescription?: string;
};

function compactDate(isoDate: string) {
  return isoDate.replaceAll("-", "");
}

function nextDate(isoDate: string) {
  const date = new Date(`${isoDate}T12:00:00`);
  date.setDate(date.getDate() + 1);
  return date.toISOString().slice(0, 10);
}

function stamp() {
  return new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

export function googleCalendarUrl(event: CalendarEvent) {
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: event.title,
    dates: `${compactDate(event.date)}/${compactDate(nextDate(event.date))}`,
    details: event.details,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function outlookCalendarUrl(event: CalendarEvent) {
  const params = new URLSearchParams({
    subject: event.title,
    startdt: `${event.date}T17:00:00`,
    enddt: `${event.date}T18:00:00`,
    body: event.details,
    allday: "false",
  });
  return `https://outlook.live.com/calendar/0/deeplink/compose?${params.toString()}`;
}

export function yahooCalendarUrl(event: CalendarEvent) {
  const params = new URLSearchParams({
    v: "60",
    title: event.title,
    st: `${compactDate(event.date)}T170000`,
    et: `${compactDate(event.date)}T180000`,
    desc: event.details,
  });
  return `https://calendar.yahoo.com/?${params.toString()}`;
}

export function buildIcs(events: CalendarEvent[]) {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Brambleats//Meal Plan//EN",
    "CALSCALE:GREGORIAN",
  ];
  for (const event of events) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${compactDate(event.date)}-${event.title.replace(/\s+/g, "-")}@brambleats`,
      `DTSTAMP:${stamp()}`,
      `DTSTART;VALUE=DATE:${compactDate(event.date)}`,
      `DTEND;VALUE=DATE:${compactDate(nextDate(event.date))}`,
      `SUMMARY:${event.title.replace(/\n/g, " ")}`,
      `DESCRIPTION:${event.details.replace(/\n/g, "\\n")}`,
    );
    if (event.alarmDescription) {
      lines.push(
        "BEGIN:VALARM",
        "ACTION:DISPLAY",
        `DESCRIPTION:${event.alarmDescription.replace(/\n/g, " ")}`,
        "TRIGGER:-P1D",
        "END:VALARM",
      );
    }
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

export function downloadIcs(filename: string, events: CalendarEvent[]) {
  const blob = new Blob([buildIcs(events)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function openCalendarEvent(provider: CalendarProvider, event: CalendarEvent) {
  openCalendarEvents(provider, [event]);
}

export function openCalendarEvents(provider: CalendarProvider, events: CalendarEvent[]) {
  if (events.length === 0) return;
  if (provider === "google") {
    for (const event of events) window.open(googleCalendarUrl(event), "_blank", "noopener,noreferrer");
    return;
  }
  if (provider === "outlook") {
    for (const event of events) window.open(outlookCalendarUrl(event), "_blank", "noopener,noreferrer");
    return;
  }
  if (provider === "yahoo") {
    for (const event of events) window.open(yahooCalendarUrl(event), "_blank", "noopener,noreferrer");
    return;
  }
  const filename = events.length > 1 ? "brambleats-meal-and-prep.ics" : `${events[0].title.replace(/\s+/g, "-").toLowerCase()}.ics`;
  downloadIcs(filename, events);
}

export function calendarActionLabel(provider: CalendarProvider | null) {
  if (!provider) return "Add to my calendar";
  return CALENDAR_OPTIONS.find((option) => option.id === provider)?.label ?? "Add to my calendar";
}
