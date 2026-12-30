"use client";

import { useEffect, useState } from "react";
import { StaffGate } from "@/components/StaffGate";
import { api } from "@/lib/client";
import type { AisleOrder, Store, StoreLocation } from "@/lib/types";

export default function StoreQueuePage() {
  const [stores, setStores] = useState<Store[]>([]);
  const [locations, setLocations] = useState<StoreLocation[]>([]);
  const [aisles, setAisles] = useState<AisleOrder[]>([]);

  async function load() {
    const data = await api<{ stores: Store[]; locations: StoreLocation[]; aisles: AisleOrder[] }>(
      "/api/v1/staff/stores",
    );
    setStores(data.stores);
    setLocations(data.locations);
    setAisles(data.aisles);
  }

  useEffect(() => {
    api<{ stores: Store[]; locations: StoreLocation[]; aisles: AisleOrder[] }>("/api/v1/staff/stores")
      .then((data) => {
        setStores(data.stores);
        setLocations(data.locations);
        setAisles(data.aisles);
      })
      .catch(() => undefined);
  }, []);

  async function review(storeId: string, status: "validated" | "sent_back") {
    await api("/api/v1/staff/stores", {
      method: "POST",
      body: JSON.stringify({ storeId, status }),
    });
    await load();
  }

  return (
    <StaffGate path="/api/v1/staff/stores">
      <div className="stack">
        <h1>Store review</h1>
        {stores.map((store) => (
          <article key={store.id} className="card stack">
            <h2>{store.name}</h2>
            <p className="muted">Status: {store.status}</p>
            {locations
              .filter((location) => location.storeId === store.id)
              .map((location) => (
                <p key={location.id}>
                  {location.label}, {location.city}
                </p>
              ))}
            {aisles
              .filter((aisle) => aisle.storeId === store.id)
              .map((aisle) => (
                <ul key={aisle.id}>
                  {aisle.aisles.map((row) => (
                    <li key={row.category}>
                      {row.category}: {row.aisle}
                    </li>
                  ))}
                </ul>
              ))}
            <div className="row">
              <button className="btn" type="button" onClick={() => review(store.id, "validated")}>
                Validate
              </button>
              <button className="btn ghost" type="button" onClick={() => review(store.id, "sent_back")}>
                Send back
              </button>
            </div>
          </article>
        ))}
      </div>
    </StaffGate>
  );
}
