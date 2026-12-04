import type { Metadata } from "next";
import TopNav from "@/components/layout/TopNav";
import PrivacyNote from "@/components/features/privacy/PrivacyNote";

export const metadata: Metadata = { title: "Privacy note · LinguaStream" };

export default function Privacy() {
  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <TopNav />
      <main className="flex w-full flex-1 flex-col">
        <PrivacyNote />
      </main>
    </div>
  );
}
