"use client";

import type { PlacementRank } from "@linguastream/contracts";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { usePlacement, useSetPlacement } from "@/hooks/usePlacement";
import { useUser } from "@/hooks/useUser";
import BandPicker from "./BandPicker";
import OnboardingSteps from "./OnboardingSteps";
import PlacementPreview from "./PlacementPreview";

const LANGUAGE_NAMES: Record<string, string> = { de: "German", en: "English", uk: "Ukrainian" };

const nameOf = (code: string) => LANGUAGE_NAMES[code] ?? code;

export default function LevelStep({ next }: { next: string | null }) {
  const router = useRouter();
  const placement = usePlacement();
  const user = useUser();
  const save = useSetPlacement();
  const [picked, setPicked] = useState<number | null>(null);
  const chosen = picked ?? placement.data?.current_rank ?? null;

  const languages =
    user.data && `Languages: ${nameOf(user.data.learning_language)} → ${nameOf(user.data.native_language)}`;

  const finish = () => {
    if (chosen === null) return;
    save.mutate(chosen as PlacementRank, {
      onSuccess: () => {
        router.push(next ?? "/dashboard/personal");
        router.refresh();
      },
    });
  };

  return (
    <main className="mx-auto flex w-full max-w-[1080px] flex-col gap-6 px-6 py-10 max-[899px]:pb-28 max-[560px]:px-4">
      {!next && <OnboardingSteps current={2} done={languages || undefined} />}
      <div className="flex flex-col gap-1.5">
        <h1 className="text-[26px] leading-tight font-bold tracking-[-0.01em] text-balance">
          Which words do you already know?
        </h1>
        <p className="max-w-[60ch] text-sm text-text-2">
          Click the last row where you know every word. You can change any word later.
        </p>
      </div>

      {placement.data ? (
        <div className="grid items-start gap-5 min-[900px]:grid-cols-[minmax(0,1.4fr)_minmax(300px,1fr)]">
          <BandPicker bands={placement.data.bands} chosen={chosen} onChoose={setPicked} />
          <PlacementPreview bands={placement.data.bands} preview={placement.data.preview} chosen={chosen}>
            <div className="flex flex-col gap-2 max-[899px]:fixed max-[899px]:inset-x-0 max-[899px]:bottom-0 max-[899px]:z-10 max-[899px]:border-t max-[899px]:border-border max-[899px]:bg-background max-[899px]:px-4 max-[899px]:py-3">
              <div className="flex gap-2">
                <Button asChild variant="secondary">
                  <Link href={next ? `/onboarding?next=${encodeURIComponent(next)}` : "/onboarding"}>Back</Link>
                </Button>
                <Button className="flex-1" disabled={chosen === null || save.isPending} onClick={finish}>
                  {save.isPending ? "Saving…" : next ? "Save" : "Continue"}
                </Button>
              </div>
              {save.isError && (
                <p role="alert" className="text-[13px] text-destructive">
                  Couldn&apos;t save your level. Check your connection and try again.
                </p>
              )}
            </div>
          </PlacementPreview>
        </div>
      ) : placement.isError ? (
        <div role="alert" className="flex flex-col items-start gap-3">
          <p className="text-sm text-text-2">Couldn&apos;t load the word lists.</p>
          <Button variant="secondary" onClick={() => void placement.refetch()}>
            Try again
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-1.5" aria-busy="true" aria-label="Loading">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-11 rounded-lg" />
          ))}
        </div>
      )}
    </main>
  );
}
