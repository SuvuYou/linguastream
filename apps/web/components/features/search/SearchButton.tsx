"use client";

import { Search } from "lucide-react";
import { useSearchOverlay } from "@/lib/search/overlay-store";

export default function SearchButton() {
  const setOpen = useSearchOverlay((state) => state.setOpen);
  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      aria-keyshortcuts="Control+K Meta+K"
      className="flex h-9 w-[240px] shrink items-center gap-2 rounded-lg border border-border bg-raised px-3 text-sm text-text-3 transition-colors hover:bg-raised-2 hover:text-text-2 focus-visible:outline-2 focus-visible:outline-ring max-[760px]:w-9 max-[760px]:justify-center max-[760px]:px-0"
    >
      <Search aria-hidden="true" className="size-4 shrink-0" />
      <span className="truncate max-[760px]:sr-only">Search your videos</span>
      <kbd aria-hidden="true" className="ml-auto rounded-xs border border-border px-1 font-mono text-[11px] max-[760px]:hidden">
        ⌘K
      </kbd>
    </button>
  );
}
