import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/demo/session";

export default async function HomePage() {
  const user = await getSessionUser();
  if (!user) redirect("/sign-in");
  if (!user.setupComplete) redirect("/setup");
  redirect("/plan");
}
