"use client";

import { useEffect, useState } from "react";
import { StaffGate } from "@/components/StaffGate";
import { api } from "@/lib/client";
import { LEVEL_LABELS } from "@/lib/permissions";
import type { Profile, StaffLevel } from "@/lib/types";

const LEVELS: StaffLevel[] = ["member", "helper", "lead", "admin", "owner"];

export default function PeoplePage() {
  const [users, setUsers] = useState<Profile[]>([]);
  const [error, setError] = useState("");

  async function load() {
    const data = await api<{ users: Profile[] }>("/api/v1/staff/people");
    setUsers(data.users);
  }

  useEffect(() => {
    api<{ users: Profile[] }>("/api/v1/staff/people")
      .then((data) => setUsers(data.users))
      .catch(() => undefined);
  }, []);

  async function setLevel(userId: string, level: StaffLevel) {
    setError("");
    try {
      await api("/api/v1/staff/people", {
        method: "POST",
        body: JSON.stringify({ userId, level }),
      });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not change that level.");
    }
  }

  return (
    <StaffGate path="/api/v1/staff/people">
      <div className="stack">
        <h1>People</h1>
        {users.map((person) => (
          <article key={person.id} className="card stack">
            <strong>{person.displayName}</strong>
            <p className="muted">{person.email}</p>
            <label className="field">
              Level
              <select
                value={person.level}
                onChange={(event) => setLevel(person.id, event.target.value as StaffLevel)}
              >
                {LEVELS.map((level) => (
                  <option key={level} value={level}>
                    {LEVEL_LABELS[level]}
                  </option>
                ))}
              </select>
            </label>
          </article>
        ))}
        {error ? <p style={{ color: "var(--red)" }}>{error}</p> : null}
      </div>
    </StaffGate>
  );
}
