"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/plan", label: "Plan" },
  { href: "/list", label: "List" },
  { href: "/recipes", label: "Recipes" },
];

export function BottomNav() {
  const pathname = usePathname();
  const kitchenActive = pathname === "/kitchen" || pathname.startsWith("/kitchen/");
  const prefsActive = pathname === "/preferences" || pathname.startsWith("/preferences/");

  return (
    <nav className="bottom-nav no-print" aria-label="Main">
      {TABS.map((tab) => (
        <Link
          key={tab.href}
          href={tab.href}
          className={pathname === tab.href || pathname.startsWith(`${tab.href}/`) ? "active" : ""}
        >
          {tab.label}
        </Link>
      ))}
      <div className={`nav-kitchen ${kitchenActive || prefsActive ? "active" : ""}`}>
        <Link href="/kitchen" className={kitchenActive ? "active" : ""}>
          Kitchen
        </Link>
        <Link
          href="/preferences"
          className={`nav-more ${prefsActive ? "active" : ""}`}
          aria-label="Preferences and more settings"
        >
          …
        </Link>
      </div>
    </nav>
  );
}
