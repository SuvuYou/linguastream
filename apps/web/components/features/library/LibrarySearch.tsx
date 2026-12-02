"use client";

import { LIBRARY_SEARCH_MAX } from "@linguastream/contracts";
import { Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from "@/components/ui/input-group";

export const SEARCH_DEBOUNCE_MS = 300;

export default function LibrarySearch({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => () => clearTimeout(timer.current ?? undefined), []);

  const change = (next: string, immediate = false) => {
    setDraft(next);
    clearTimeout(timer.current ?? undefined);
    if (immediate) onChange(next.trim());
    else
      timer.current = setTimeout(() => onChange(next.trim()), SEARCH_DEBOUNCE_MS);
  };

  return (
    <InputGroup className="h-9 w-full bg-raised sm:w-72">
      <InputGroupAddon>
        <Search aria-hidden="true" className="size-4 text-text-3" />
      </InputGroupAddon>
      <InputGroupInput
        ref={input}
        type="search"
        value={draft}
        maxLength={LIBRARY_SEARCH_MAX}
        onChange={(e) => change(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape" && draft) {
            e.preventDefault();
            change("", true);
          }
        }}
        placeholder="Search by title or channel"
        aria-label="Search the library"
        className="text-sm [&::-webkit-search-cancel-button]:appearance-none"
      />
      {draft && (
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            size="icon-xs"
            aria-label="Clear search"
            onClick={() => {
              change("", true);
              input.current?.focus();
            }}
            className="size-7 text-text-3 hover:bg-raised-2 hover:text-foreground"
          >
            <X aria-hidden="true" className="size-4" />
          </InputGroupButton>
        </InputGroupAddon>
      )}
    </InputGroup>
  );
}
