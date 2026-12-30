import { forbid, json, requireUser } from "@/lib/api";
import { loadDemoDb, saveDemoDb } from "@/lib/demo/db";
import { canValidateStores } from "@/lib/permissions";

export async function GET() {
  const { user, response } = await requireUser();
  if (!user) return response;
  const denied = forbid(user, canValidateStores(user));
  if (denied) return denied;
  const db = await loadDemoDb();
  return json({ stores: db.stores, locations: db.locations, aisles: db.aisles });
}

export async function POST(request: Request) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const denied = forbid(user, canValidateStores(user));
  if (denied) return denied;
  const body = (await request.json()) as {
    storeId?: string;
    status?: "validated" | "sent_back";
    reviewNote?: string;
  };
  const db = await loadDemoDb();
  const store = db.stores.find((item) => item.id === body.storeId);
  if (!store) return json({ error: "Store not found." }, 404);
  store.status = body.status ?? store.status;
  store.reviewNote = body.reviewNote ?? null;
  for (const aisle of db.aisles.filter((item) => item.storeId === store.id)) {
    aisle.status = store.status === "validated" ? "validated" : "sent_back";
  }
  await saveDemoDb(db);
  return json({ store });
}
