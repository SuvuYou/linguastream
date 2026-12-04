import type { NotebookCounts, WordStatus } from "@linguastream/contracts";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { STATUS_DOT, STATUS_TABS } from "./status";

export default function StatusTabs({
  value,
  counts,
  onChange,
}: {
  value: WordStatus | null;
  counts: NotebookCounts | undefined;
  onChange(status: WordStatus | null): void;
}) {
  return (
    <Tabs value={value ?? "all"} onValueChange={(next) => onChange(next === "all" ? null : (next as WordStatus))}>
      <TabsList variant="line" aria-label="Status" className="w-full overflow-x-auto">
        {STATUS_TABS.map(([tab, label]) => (
          <TabsTrigger key={tab} value={tab} aria-controls="notebook-words" className="gap-1.5">
            {tab !== "all" && tab !== "ignored" && (
              <span aria-hidden="true" className={cn("size-2 rounded-full", STATUS_DOT[tab])} />
            )}
            {label}
            <span className="font-mono text-xs font-normal text-text-3">{counts ? counts[tab] : ""}</span>
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
