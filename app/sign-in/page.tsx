"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BrandMark } from "@/components/BrandMark";
import { api } from "@/lib/client";
import { DEMO_ACCOUNTS } from "@/lib/seed/catalog";

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("cook@demo.brambleats.ca");
  const [password, setPassword] = useState("");
  const [demoMode, setDemoMode] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api<{ demoMode: boolean }>("/api/v1/health")
      .then((data) => setDemoMode(data.demoMode))
      .catch(() => setDemoMode(true));
  }, []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/api/v1/auth/demo", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      router.replace("/plan");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="app-main" style={{ paddingTop: 40 }}>
      <div className="stack">
        <div className="row" style={{ alignItems: "center" }}>
          <BrandMark size={52} />
          <div>
            <h1 style={{ margin: 0 }}>Brambleats</h1>
            <p className="muted" style={{ margin: 0 }}>
              Take the prickly side out of meal planning.
            </p>
          </div>
        </div>
        {demoMode ? (
          <div className="banner">Demo mode is on. Use a sample account below. Live email and Google sign-in wait for Supabase keys.</div>
        ) : null}
        <form className="card stack" onSubmit={onSubmit}>
          <label className="field">
            Email
            <input value={email} onChange={(event) => setEmail(event.target.value)} type="email" required />
          </label>
          <label className="field">
            Password
            <input
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              type="password"
              placeholder={demoMode ? "Any password in demo mode" : "Password"}
            />
          </label>
          {error ? <p style={{ color: "var(--red)" }}>{error}</p> : null}
          <button className="btn" disabled={busy} type="submit">
            Sign in with email
          </button>
          <button className="btn secondary" type="button" disabled>
            Continue with Google
          </button>
        </form>
        {demoMode ? (
          <div className="card stack">
            <h2 style={{ margin: 0 }}>Demo accounts</h2>
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.email}
                className="btn ghost"
                type="button"
                onClick={() => setEmail(account.email)}
              >
                {account.displayName}: {account.email}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </main>
  );
}
