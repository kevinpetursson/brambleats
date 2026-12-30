"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { CALENDAR_OPTIONS } from "@/lib/calendar";
import { LEVEL_LABELS, SCOPE_LABELS } from "@/lib/permissions";
import type { CalendarProvider, Preferences, SessionUser, UnitSystem } from "@/lib/types";

export default function PreferencesPage() {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [links, setLinks] = useState<{ href: string; label: string }[]>([]);
  const [calendarProvider, setCalendarProvider] = useState<CalendarProvider | "">("");
  const [unitSystem, setUnitSystem] = useState<UnitSystem>("metric");

  useEffect(() => {
    api<{ user: SessionUser | null; staffLinks: { href: string; label: string }[] }>("/api/v1/me")
      .then((me) => {
        setUser(me.user);
        setLinks(me.staffLinks ?? []);
        setCalendarProvider(me.user?.preferences?.calendarProvider ?? "");
        setUnitSystem(me.user?.preferences?.unitSystem ?? "metric");
      })
      .catch(() => undefined);
  }, []);

  async function signOut() {
    await api("/api/v1/auth/sign-out", { method: "POST" });
    router.replace("/sign-in");
  }

  return (
    <div className="stack">
      <div className="page-head">
        <h1>Preferences</h1>
        <Link className="btn ghost" href="/kitchen">
          Kitchen
        </Link>
      </div>
      <p className="muted">Household choices and later settings live here. Pantry stays in Kitchen.</p>
      <div className="card stack">
        <p>
          {user?.displayName}
          {user && user.level !== "member" ? ` · ${LEVEL_LABELS[user.level]}` : ""}
        </p>
        {user?.scopes.length ? (
          <p className="muted">{user.scopes.map((scope) => SCOPE_LABELS[scope]).join(", ")}</p>
        ) : null}
        <label className="field">
          Preferred calendar
          <select
            value={calendarProvider}
            onChange={async (event) => {
              const next = event.target.value as CalendarProvider | "";
              setCalendarProvider(next);
              await api<{ preferences: Preferences }>("/api/v1/preferences", {
                method: "PUT",
                body: JSON.stringify({ calendarProvider: next || null }),
              });
            }}
          >
            <option value="">Ask each time</option>
            {CALENDAR_OPTIONS.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Recipe units
          <select
            value={unitSystem}
            onChange={async (event) => {
              const next = event.target.value as UnitSystem;
              setUnitSystem(next);
              await api<{ preferences: Preferences }>("/api/v1/preferences", {
                method: "PUT",
                body: JSON.stringify({ unitSystem: next }),
              });
            }}
          >
            <option value="metric">Metric</option>
            <option value="imperial">Imperial</option>
          </select>
        </label>
        <Link className="btn ghost" href="/setup">
          Edit meal setup
        </Link>
        <button className="btn ghost" type="button" onClick={signOut}>
          Sign out
        </button>
      </div>
      {links.length > 0 ? (
        <div className="card stack">
          <h2>Staff jobs</h2>
          {links.map((link) => (
            <Link key={link.href} className="btn ghost" href={link.href}>
              {link.label}
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}
