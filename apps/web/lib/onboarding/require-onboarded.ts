import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/firebase/session";

export async function requireOnboarded(): Promise<void> {
  const user = await getCurrentUser();
  if (user && user.onboardedAt === null) redirect("/onboarding");
}
