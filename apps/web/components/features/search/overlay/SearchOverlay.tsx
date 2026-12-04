"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useShortcuts } from "@/hooks/useShortcuts";
import { useSearchOverlay } from "@/lib/search/overlay-store";
import Results from "./Results";
import SearchField from "./SearchField";
import { HINTS, SEARCH_DEBOUNCE_MS } from "./text";
import useDebounced from "./useDebounced";

export { SEARCH_DEBOUNCE_MS };

export default function SearchOverlay() {
  const { open, setOpen, toggle, query, setQuery, exact, scope } = useSearchOverlay();
  const debounced = useDebounced(query.trim(), SEARCH_DEBOUNCE_MS);
  const pathname = usePathname();
  const firstPath = useRef(pathname);
  useEffect(() => {
    if (pathname === firstPath.current) return;
    firstPath.current = pathname;
    setQuery("");
  }, [pathname, setQuery]);

  useShortcuts([{ code: "KeyK", mod: true, run: toggle }]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        showCloseButton={false}
        className="top-[72px] flex w-[min(720px,calc(100%-2rem))] max-w-none translate-y-0 flex-col gap-0 overflow-hidden rounded-[20px] border-foreground/10 bg-popup p-0 sm:max-w-none"
      >
        <DialogTitle className="sr-only">Search your videos</DialogTitle>
        <DialogDescription className="sr-only">Find a word or phrase in your videos and open it at that line.</DialogDescription>
        <SearchField expanded={debounced.length > 0} />
        {debounced ? (
          <Results
            key={`${debounced}|${exact}|${scope}`}
            query={debounced}
            exact={exact}
            scope={scope}
            onClose={() => setOpen(false)}
          />
        ) : (
          <p className="px-4 py-6 text-sm text-text-3">{HINTS[scope]}</p>
        )}
      </DialogContent>
    </Dialog>
  );
}
