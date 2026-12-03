import type { SearchScope } from "@linguastream/contracts";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Kbd } from "@/components/ui/kbd";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Toggle } from "@/components/ui/toggle";
import { useSearchOverlay } from "@/lib/search/overlay-store";
import { SCOPES } from "./text";

export default function SearchField({ expanded }: { expanded: boolean }) {
  const { query, setQuery, exact, toggleExact, scope, setScope } = useSearchOverlay();
  return (
    <div className="flex items-center gap-2.5 border-b border-border px-4 py-4">
      <Search aria-hidden="true" className="size-5 text-text-3" />
      <Input
        id="library-search-input"
        type="search"
        role="combobox"
        aria-expanded={expanded}
        aria-controls="library-search-results"
        aria-label="Search your videos"
        autoComplete="off"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.altKey && event.code === "KeyE") {
            event.preventDefault();
            toggleExact();
          }
        }}
        placeholder="Search a word or phrase in your videos"
        className="h-auto flex-1 rounded-none border-0 bg-transparent p-0 text-base focus-visible:outline-none md:text-base [&::-webkit-search-cancel-button]:hidden"
      />
      <Select value={scope} onValueChange={(value) => setScope(value as SearchScope)}>
        <SelectTrigger
          size="sm"
          aria-label="Search in"
          className="h-6 min-w-0 gap-1 rounded-full bg-transparent pr-1.5 pl-2.5 text-xs text-text-2 data-[size=sm]:h-6"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent align="end">
          {SCOPES.map(([value, label]) => (
            <SelectItem key={value} value={value}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Toggle variant="pill" pressed={exact} onPressedChange={toggleExact} title="Match the words exactly as typed (Alt+E)">
        Exact
      </Toggle>
      <Kbd>Esc</Kbd>
    </div>
  );
}
