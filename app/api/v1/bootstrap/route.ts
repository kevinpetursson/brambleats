import { json } from "@/lib/api";
import { loadDemoDb } from "@/lib/demo/db";
import { LIKE_OPTIONS, RESTRICTION_OPTIONS } from "@/lib/seed/catalog";

export async function GET() {
  const db = await loadDemoDb();
  return json({
    likes: LIKE_OPTIONS,
    restrictions: RESTRICTION_OPTIONS,
    stores: db.stores,
    locations: db.locations,
  });
}
