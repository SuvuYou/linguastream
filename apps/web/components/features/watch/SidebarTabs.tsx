import { cn } from "@/lib/utils";

export type SidebarTab = "transcript" | "words";

const LABELS: Record<SidebarTab, string> = { transcript: "Transcript", words: "Words" };

export default function SidebarTabs({
  tabs,
  value,
  onChange,
}: {
  tabs: readonly SidebarTab[];
  value: SidebarTab;
  onChange(tab: SidebarTab): void;
}) {
  if (tabs.length === 1)
    return (
      <h2 className="flex h-[34px] items-center rounded-md bg-tab-on px-2 text-[13px] font-semibold text-accent-text">
        {LABELS[value]}
      </h2>
    );
  return (
    <div role="tablist" aria-label="Sidebar" className="flex items-center gap-0.5">
      {tabs.map((tab) => (
        <button
          key={tab}
          type="button"
          role="tab"
          aria-selected={tab === value}
          onClick={() => onChange(tab)}
          className={cn(
            "flex h-[34px] items-center rounded-md px-2 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-ring",
            tab === value ? "bg-tab-on text-accent-text" : "text-text-2 hover:bg-raised hover:text-foreground",
          )}
        >
          {LABELS[tab]}
        </button>
      ))}
    </div>
  );
}
