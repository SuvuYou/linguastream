"use client";

import type { SenseRef } from "@linguastream/contracts";
import { useWordUsage } from "@/hooks/useWordExtras";

export default function UsageTip({ language, sense }: { language: string; sense: SenseRef }) {
  const { data } = useWordUsage(language, sense, true);
  const tip = data?.tip;
  if (!tip) return null;
  return (
    <aside aria-label="Usage" className="mt-1 flex flex-col gap-1.5 rounded-md bg-foreground/5 px-3 py-2">
      <span className="flex flex-wrap items-center gap-1.5">
        <b className="text-[11px] font-semibold tracking-[0.06em] text-text-3 uppercase">Usage</b>
        {tip.labels.map((label) => (
          <span key={label} className="rounded-xs bg-primary/14 px-1.5 py-0.5 text-xs text-accent-text">
            {label}
          </span>
        ))}
      </span>
      {tip.note && (
        <p className="text-[13px] leading-[1.45] text-text-2">
          {tip.note}
          {tip.source === "ai" && <span className="text-xs text-text-3"> Written by AI.</span>}
        </p>
      )}
    </aside>
  );
}
