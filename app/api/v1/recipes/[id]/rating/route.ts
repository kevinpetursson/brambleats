import { error, json, requireUser } from "@/lib/api";
import { loadDemoDb, saveDemoDb } from "@/lib/demo/db";
import { createId } from "@/lib/ids";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const { id } = await context.params;
  const body = (await request.json()) as { stars?: number };
  const stars = Number(body.stars);
  if (stars < 1 || stars > 5) return error("Choose a rating from 1 to 5.");
  const db = await loadDemoDb();
  const recipe = db.recipes.find((item) => item.id === id && item.status === "published");
  if (!recipe) return error("Recipe not found.", 404);
  const existing = db.ratings.find((item) => item.userId === user.id && item.recipeId === id);
  if (existing) {
    existing.stars = stars;
  } else {
    db.ratings.push({
      id: createId("rate"),
      userId: user.id,
      recipeId: id,
      stars,
      createdAt: new Date().toISOString(),
    });
  }
  await saveDemoDb(db);
  return json({ ok: true });
}
