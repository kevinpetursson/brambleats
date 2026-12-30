import { error, json, requireUser } from "@/lib/api";
import { loadDemoDb, saveDemoDb } from "@/lib/demo/db";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const { id } = await context.params;
  const db = await loadDemoDb();
  const comment = db.comments.find((item) => item.id === id);
  if (!comment) return error("Comment not found.", 404);
  comment.reported = true;
  await saveDemoDb(db);
  return json({ comment });
}
