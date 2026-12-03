"use client";

import type { SensePick, WordLookup, WordStatus } from "@linguastream/contracts";
import { X } from "lucide-react";
import { Popover } from "radix-ui";
import type { RefObject } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { personalTranslation, senseRefFor } from "@/lib/vocabulary/personal";
import { contextGloss } from "@/lib/watch/sense";
import { rankLook, type RankLook } from "@/lib/watch/words";
import SaveWordButton from "./SaveWordButton";
import StatusPicker from "./StatusPicker";

export interface WordPopupState {
  lemma: string;
  status: WordStatus | null;
  lookup: WordLookup | undefined;
  isLoading: boolean;
  isError: boolean;
  sense: { pick: SensePick | null; loading: boolean };
}

const RANK_TITLES: Record<RankLook, string> = {
  worth: "Worth learning: common, not known yet",
  known: "Frequency rank: you know this word",
  rare: "Frequency rank",
};

export function Rank({ rank, status }: { rank: number; status: WordStatus | null }) {
  const look = rankLook(rank, status);
  return (
    <span
      title={RANK_TITLES[look]}
      data-rank={look}
      className={cn(
        "flex items-center gap-1 rounded-xs px-1.5 py-0.5 font-mono text-[11px] tabular-nums",
        look === "worth" && "bg-[var(--a14)] text-accent-text",
        look === "known" && "text-known-text",
        look === "rare" && "text-text-3",
      )}
    >
      {look === "worth" && <span aria-hidden="true" className="size-1.5 rounded-full bg-primary" />}#{rank}
    </span>
  );
}

function Pill({ children, title }: { children: React.ReactNode; title?: string }) {
  return (
    <span title={title} className="rounded-xs bg-raised px-1.5 py-0.5 text-[11px] text-text-2">
      {children}
    </span>
  );
}

function Body({ state, language }: { state: WordPopupState; language: string }) {
  const { lookup } = state;
  if (state.isError)
    return <p className="text-sm text-text-2">Couldn&apos;t load this word. Close and click it again.</p>;
  if (!lookup)
    return (
      <div className="flex flex-col gap-2" aria-hidden="true">
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-4 w-1/3" />
      </div>
    );
  const inContext = contextGloss(lookup, state.sense.pick);
  const yours = personalTranslation(lookup.personal, senseRefFor(lookup.entries, state.sense.pick), lookup.entries);
  if (!lookup.gloss && !inContext && !yours)
    return <p className="text-sm text-text-3">No dictionary entry for this word yet.</p>;
  return (
    <p className="flex flex-wrap items-baseline gap-2 text-base">
      <span
        lang={
          yours
            ? lookup.native_language
            : inContext
              ? state.sense.pick?.gloss
                ? lookup.native_language
                : "en"
              : (lookup.gloss_language ?? undefined)
        }
      >
        {yours?.text ?? inContext ?? lookup.gloss}
      </span>
      {yours ? (
        <span className="text-xs text-text-3">your translation</span>
      ) : inContext ? (
        <span className="text-xs text-accent-text">in this sentence</span>
      ) : (
        state.sense.loading && (
          <span role="status" className="text-xs text-text-3 motion-safe:animate-pulse">
            checking this sentence…
          </span>
        )
      )}
      {lookup.ai && lookup.entries.length === 0 && (
        <Pill title="Not in the dictionary; written by AI">AI</Pill>
      )}
      {lookup.ai && lookup.ai.parts.length > 1 && (
        <span lang={language} className="text-[13px] text-text-3">
          {lookup.ai.parts.join(" + ")}
        </span>
      )}
    </p>
  );
}

export default function WordPopup({
  anchorRef,
  open,
  language,
  state,
  onStatusChange,
  onDetails,
  onSave,
  saving,
  onClose,
}: {
  anchorRef: RefObject<HTMLElement | null>;
  open: boolean;
  language: string;
  state: WordPopupState | null;
  onStatusChange(status: WordStatus): void;
  onDetails(): void;
  onSave(): void;
  saving: boolean;
  onClose(): void;
}) {
  const lookup = state?.lookup;
  const pos = lookup?.entries[0]?.pos ?? lookup?.ai?.pos ?? null;

  return (
    <Popover.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Popover.Anchor virtualRef={anchorRef as RefObject<HTMLElement>} />
      <Popover.Portal>
        {state && (
          <Popover.Content
            side="top"
            align="center"
            sideOffset={14}
            collisionPadding={12}
            aria-label={`Word: ${state.lemma}`}
            onOpenAutoFocus={(event) => event.preventDefault()}
            onInteractOutside={(event) => {
              if (
                event.target instanceof Element &&
                event.target.closest("[data-word]")
              )
                event.preventDefault();
            }}
            className="z-50 flex w-[min(336px,calc(100vw-24px))] flex-col gap-2.5 rounded-2xl border border-border bg-popup p-4 text-sm text-foreground shadow-float backdrop-blur-[20px] data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 motion-reduce:animate-none"
          >
            <div className="flex items-center gap-1.5">
              <span lang={language} className="min-w-0 truncate text-xl font-bold">
                {state.lemma}
              </span>
              {pos && <Pill>{pos}</Pill>}
              <span className="ml-auto flex items-center gap-0.5">
                {lookup?.rank != null && <Rank rank={lookup.rank} status={state.status} />}
                <Popover.Close
                  aria-label="Close"
                  className="flex size-7 items-center justify-center rounded-sm text-text-3 transition-colors hover:bg-raised hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <X className="size-[15px]" />
                </Popover.Close>
              </span>
            </div>
            <Body state={state} language={language} />
            <StatusPicker value={state.status} onChange={onStatusChange} />
            <div className="flex gap-2">
              <SaveWordButton lookup={lookup} saving={saving} onSave={onSave} className="flex-1" />
              <Button
                variant="ghost"
                disabled={!lookup}
                onClick={onDetails}
                className="bg-foreground/8 text-foreground hover:bg-foreground/12"
              >
                Details
              </Button>
            </div>
          </Popover.Content>
        )}
      </Popover.Portal>
    </Popover.Root>
  );
}
