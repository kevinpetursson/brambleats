import { isDemoMode } from "@/lib/env";
import { json } from "@/lib/api";

export async function GET() {
  return json({ ok: true, demoMode: isDemoMode(), version: "v1" });
}
