"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";

export function StaffGate({
  path,
  children,
}: {
  path: string;
  children: React.ReactNode;
}) {
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    api(path)
      .then(() => setAllowed(true))
      .catch((err) => {
        setAllowed(false);
        setMessage(err instanceof Error ? err.message : "You cannot open this queue.");
      });
  }, [path]);

  if (allowed === null) return <p>Checking access…</p>;
  if (!allowed) {
    return (
      <div className="card">
        <h1>Queue closed</h1>
        <p>{message}</p>
      </div>
    );
  }
  return <>{children}</>;
}
