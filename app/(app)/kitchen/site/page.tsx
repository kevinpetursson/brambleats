"use client";

import { FormEvent, useEffect, useState } from "react";
import { StaffGate } from "@/components/StaffGate";
import { api } from "@/lib/client";

export default function SiteSettingsPage() {
  const [siteName, setSiteName] = useState("Brambleats");
  const [saved, setSaved] = useState("");

  useEffect(() => {
    api<{ siteName: string }>("/api/v1/staff/site")
      .then((data) => setSiteName(data.siteName))
      .catch(() => undefined);
  }, []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    const data = await api<{ siteName: string }>("/api/v1/staff/site", {
      method: "PUT",
      body: JSON.stringify({ siteName }),
    });
    setSiteName(data.siteName);
    setSaved("Saved.");
  }

  return (
    <StaffGate path="/api/v1/staff/site">
      <form className="stack" onSubmit={onSubmit}>
        <h1>Site settings</h1>
        <label className="field">
          Site name
          <input value={siteName} onChange={(event) => setSiteName(event.target.value)} />
        </label>
        <button className="btn" type="submit">
          Save
        </button>
        {saved ? <p>{saved}</p> : null}
      </form>
    </StaffGate>
  );
}
