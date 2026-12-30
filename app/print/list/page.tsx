"use client";

import { useEffect, useMemo, useState } from "react";
import { api } from "@/lib/client";
import { groupGroceryItems } from "@/lib/grocery";
import type { GroceryList } from "@/lib/types";

export default function PrintListPage() {
  const [list, setList] = useState<GroceryList | null>(null);

  useEffect(() => {
    api<{ list: GroceryList | null }>("/api/v1/grocery").then((data) => setList(data.list));
  }, []);

  const groups = useMemo(() => (list ? groupGroceryItems(list.items, list.arrangement) : []), [list]);

  return (
    <main className="app-main">
      <h1>Brambleats grocery list</h1>
      <p className="no-print">
        <button className="btn" type="button" onClick={() => window.print()}>
          Print
        </button>
      </p>
      {!list ? <p>No list yet.</p> : null}
      {groups.map(([group, items]) => (
        <section key={group}>
          <h2>{group}</h2>
          {items.map((item) => (
            <label key={item.id} className={`check-row ${item.haveAtHome && !item.buyAnyway ? "have-home" : ""}`}>
              <input type="checkbox" defaultChecked={item.checked} />
              <span>
                {item.displayQuantity}
                {item.pantryNote ? <div className="muted">{item.pantryNote}</div> : null}
              </span>
            </label>
          ))}
        </section>
      ))}
    </main>
  );
}
