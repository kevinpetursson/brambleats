"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { BottomNav } from "@/components/BottomNav";
import { BrandMark } from "@/components/BrandMark";
import { api } from "@/lib/client";
import type { SessionUser } from "@/lib/types";

type MeResponse = {
  user: SessionUser | null;
  demoMode: boolean;
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [me, setMe] = useState<MeResponse | null>(null);

  useEffect(() => {
    api<MeResponse>("/api/v1/me")
      .then((data) => {
        setMe(data);
        if (!data.user) {
          router.replace("/sign-in");
          return;
        }
        if (!data.user.setupComplete && pathname !== "/setup") {
          router.replace("/setup");
        }
      })
      .catch(() => router.replace("/sign-in"));
  }, [pathname, router]);

  if (!me?.user) {
    return (
      <div className="app-shell">
        <main className="app-main">
          <p>Loading your kitchen…</p>
        </main>
      </div>
    );
  }

  return (
    <div className="app-shell">
      {me.demoMode ? (
        <div className="banner no-print">Demo mode: local sample data, not a live Supabase project.</div>
      ) : null}
      <header className="no-print" style={{ padding: "14px 16px 0", width: "min(720px, 100%)", margin: "0 auto" }}>
        <div className="row" style={{ alignItems: "center" }}>
          <BrandMark />
          <div>
            <strong className="serif">Brambleats</strong>
            <div className="muted" style={{ fontSize: 14 }}>
              {me.user.displayName}
            </div>
          </div>
        </div>
      </header>
      <main className="app-main">{children}</main>
      <BottomNav />
    </div>
  );
}
