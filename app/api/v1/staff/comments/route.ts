import { forbid, json, requireUser } from "@/lib/api";
import { loadDemoDb, saveDemoDb } from "@/lib/demo/db";
import { canModerateComments } from "@/lib/permissions";

export async function GET() {
  const { user, response } = await requireUser();
  if (!user) return response;
  const denied = forbid(user, canModerateComments(user));
  if (denied) return denied;
  const db = await loadDemoDb();
  return json({ comments: db.comments.filter((comment) => comment.reported || comment.hidden) });
}

export async function POST(request: Request) {
  const { user, response } = await requireUser();
  if (!user) return response;
  const denied = forbid(user, canModerateComments(user));
  if (denied) return denied;
  const body = (await request.json()) as { commentId?: string; hidden?: boolean };
  const db = await loadDemoDb();
  const comment = db.comments.find((item) => item.id === body.commentId);
  if (!comment) return json({ error: "Comment not found." }, 404);
  comment.hidden = Boolean(body.hidden);
  if (!comment.hidden) comment.reported = false;
  await saveDemoDb(db);
  return json({ comment });
}
