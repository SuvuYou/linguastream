import { redirect } from "next/navigation";
import { isGroupMocked } from "@/mocks/config";

export async function requireOnboarded(): Promise<void> {
  if (isGroupMocked("user")) return;
  const { getCurrentUser } = await import("@/lib/firebase/session");
  const user = await getCurrentUser();
  if (user && user.onboardedAt === null) redirect("/onboarding");
}
