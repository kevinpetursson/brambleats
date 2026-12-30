"use client";

import { useEffect, useState } from "react";
import { StaffGate } from "@/components/StaffGate";
import { api } from "@/lib/client";
import type { Comment } from "@/lib/types";

export default function CommentQueuePage() {
  const [comments, setComments] = useState<Comment[]>([]);

  async function load() {
    const data = await api<{ comments: Comment[] }>("/api/v1/staff/comments");
    setComments(data.comments);
  }

  useEffect(() => {
    api<{ comments: Comment[] }>("/api/v1/staff/comments")
      .then((data) => setComments(data.comments))
      .catch(() => undefined);
  }, []);

  async function setHidden(commentId: string, hidden: boolean) {
    await api("/api/v1/staff/comments", {
      method: "POST",
      body: JSON.stringify({ commentId, hidden }),
    });
    await load();
  }

  return (
    <StaffGate path="/api/v1/staff/comments">
      <div className="stack">
        <h1>Comment review</h1>
        {comments.length === 0 ? <p className="muted">No reported comments.</p> : null}
        {comments.map((comment) => (
          <article key={comment.id} className="card stack">
            <p>{comment.body}</p>
            <p className="muted">{comment.hidden ? "Hidden" : "Visible"}</p>
            <div className="row">
              <button className="btn" type="button" onClick={() => setHidden(comment.id, true)}>
                Hide
              </button>
              <button className="btn ghost" type="button" onClick={() => setHidden(comment.id, false)}>
                Restore
              </button>
            </div>
          </article>
        ))}
      </div>
    </StaffGate>
  );
}
