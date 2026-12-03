import { Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { NOTEBOOK_QUERY_MAX } from "@linguastream/contracts";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";

export const NOTEBOOK_SEARCH_DEBOUNCE_MS = 300;

export default function SearchBox({ value, onChange }: { value: string; onChange(value: string): void }) {
  const [draft, setDraft] = useState(value);
  const [seen, setSeen] = useState(value);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  if (value !== seen) {
    setSeen(value);
    setDraft(value);
  }
  useEffect(() => () => clearTimeout(timer.current ?? undefined), []);
  return (
    <InputGroup className="h-9 w-full bg-raised sm:w-72">
      <InputGroupAddon>
        <Search aria-hidden="true" className="size-4 text-text-3" />
      </InputGroupAddon>
      <InputGroupInput
        type="search"
        value={draft}
        maxLength={NOTEBOOK_QUERY_MAX}
        aria-label="Search words"
        placeholder="Search words, translations and notes"
        className="text-sm [&::-webkit-search-cancel-button]:appearance-none"
        onChange={(event) => {
          const next = event.target.value;
          setDraft(next);
          clearTimeout(timer.current ?? undefined);
          timer.current = setTimeout(() => onChange(next.trim()), NOTEBOOK_SEARCH_DEBOUNCE_MS);
        }}
      />
    </InputGroup>
  );
}
