"use client";

import { useEffect, useState } from "react";
import { StaffGate } from "@/components/StaffGate";
import { api } from "@/lib/client";
import { SCOPE_LABELS } from "@/lib/permissions";
import type { HelperScope, Profile } from "@/lib/types";

const ALL_SCOPES = Object.keys(SCOPE_LABELS) as HelperScope[];

export default function ScopesPage() {
  const [helpers, setHelpers] = useState<Profile[]>([]);

  async function load() {
    const data = await api<{ helpers: Profile[] }>("/api/v1/staff/scopes");
    setHelpers(data.helpers);
  }

  useEffect(() => {
    api<{ helpers: Profile[] }>("/api/v1/staff/scopes")
      .then((data) => setHelpers(data.helpers))
      .catch(() => undefined);
  }, []);

  async function save(userId: string, scopes: HelperScope[]) {
    await api("/api/v1/staff/scopes", {
      method: "POST",
      body: JSON.stringify({ userId, scopes }),
    });
    await load();
  }

  return (
    <StaffGate path="/api/v1/staff/scopes">
      <div className="stack">
        <h1>Assign helper scopes</h1>
        <p className="muted">A new helper starts with one scope.</p>
        {helpers.map((person) => (
          <article key={person.id} className="card stack">
            <strong>{person.displayName}</strong>
            <p className="muted">{person.email}</p>
            {ALL_SCOPES.map((scope) => (
              <label key={scope} className="row">
                <input
                  type="checkbox"
                  checked={person.scopes.includes(scope)}
                  onChange={(event) => {
                    const next = event.target.checked
                      ? [...person.scopes, scope]
                      : person.scopes.filter((item) => item !== scope);
                    save(person.id, next);
                  }}
                />
                {SCOPE_LABELS[scope]}
              </label>
            ))}
          </article>
        ))}
      </div>
    </StaffGate>
  );
}
