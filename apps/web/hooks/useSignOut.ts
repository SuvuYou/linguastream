"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

export function useSignOut() {
  const router = useRouter();
  const [signingOut, startTransition] = useTransition();
  const signOut = () =>
    startTransition(async () => {
      const [{ signOut: firebaseSignOut }, { auth }] = await Promise.all([
        import("firebase/auth"),
        import("@/lib/initializations/firebase/firebase"),
      ]);
      await firebaseSignOut(auth);
      await fetch("/api/auth/session", { method: "DELETE" });
      router.push("/auth/signin");
      router.refresh();
    });
  return { signOut, signingOut };
}
