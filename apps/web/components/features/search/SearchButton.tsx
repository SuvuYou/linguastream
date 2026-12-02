"use client";

import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { useSearchOverlay } from "@/lib/search/overlay-store";

export default function SearchButton() {
  const setOpen = useSearchOverlay((state) => state.setOpen);
  return (
    <Button
      variant="outline"
      onClick={() => setOpen(true)}
      aria-keyshortcuts="Control+K Meta+K"
      className="h-9 w-[240px] shrink justify-start gap-2 bg-raised px-3 text-text-3 hover:bg-raised-2 hover:text-text-2 max-[760px]:w-9 max-[760px]:justify-center max-[760px]:px-0"
    >
      <Search aria-hidden="true" className="size-4 shrink-0" />
      <span className="truncate max-[760px]:sr-only">Search your videos</span>
      <Kbd aria-hidden="true" className="ml-auto max-[760px]:hidden">
        ⌘K
      </Kbd>
    </Button>
  );
}
