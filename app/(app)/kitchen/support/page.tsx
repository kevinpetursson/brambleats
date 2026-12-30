"use client";

import { FormEvent, useState } from "react";
import { StaffGate } from "@/components/StaffGate";
import { api } from "@/lib/client";
import type { GroceryList, MealPlan } from "@/lib/types";

export default function SupportPage() {
  const [email, setEmail] = useState("cook@demo.brambleats.ca");
  const [result, setResult] = useState<{
    member: { email: string; displayName: string };
    plan: MealPlan | null;
    list: GroceryList | null;
  } | null>(null);
  const [error, setError] = useState("");

  async function lookup(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      const data = await api<{
        member: { email: string; displayName: string };
        plan: MealPlan | null;
        list: GroceryList | null;
      }>(`/api/v1/staff/support?email=${encodeURIComponent(email)}`);
      setResult(data);
    } catch (err) {
      setResult(null);
      setError(err instanceof Error ? err.message : "Lookup failed.");
    }
  }

  return (
    <StaffGate path="/api/v1/staff/support">
      <div className="stack">
        <h1>Support lookup</h1>
        <p className="muted">Use this only when a member asks for help with their plan or list.</p>
        <form className="card stack" onSubmit={lookup}>
          <label className="field">
            Member email
            <input value={email} onChange={(event) => setEmail(event.target.value)} />
          </label>
          <button className="btn" type="submit">
            Look up
          </button>
        </form>
        {result ? (
          <div className="card stack">
            <h2>{result.member.displayName}</h2>
            <p>{result.plan ? `${result.plan.days}-day plan` : "No plan yet"}</p>
            <p>{result.list ? `${result.list.items.length} grocery items` : "No grocery list yet"}</p>
          </div>
        ) : null}
        {error ? <p style={{ color: "var(--red)" }}>{error}</p> : null}
      </div>
    </StaffGate>
  );
}
