import { error, json, requireUser } from "@/lib/api";
import { loadDemoDb, saveDemoDb } from "@/lib/demo/db";
import { createId } from "@/lib/ids";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const { id } = await context.params;
  const body = (await request.json()) as { body?: string };
  if (!body.body?.trim()) return error("Write a comment first.");
  const db = await loadDemoDb();
  const recipe = db.recipes.find((item) => item.id === id && item.status === "published");
  if (!recipe) return error("Recipe not found.", 404);
  const comment = {
    id: createId("c"),
    userId: user.id,
    recipeId: id,
    body: body.body.trim(),
    hidden: false,
    reported: false,
    createdAt: new Date().toISOString(),
  };
  db.comments.push(comment);
  await saveDemoDb(db);
  return json({ comment });
}
