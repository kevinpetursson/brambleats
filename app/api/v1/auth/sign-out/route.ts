import { json } from "@/lib/api";
import { clearSession } from "@/lib/demo/session";

export async function POST() {
  await clearSession();
  return json({ ok: true });
}
