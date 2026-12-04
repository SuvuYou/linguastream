import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export type SidebarTab = "transcript" | "words" | "saved";

const LABELS: Record<SidebarTab, string> = { transcript: "Transcript", words: "Words", saved: "Saved" };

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
    <Tabs value={value} onValueChange={(next) => onChange(next as SidebarTab)}>
      <TabsList aria-label="Sidebar" className="gap-0.5">
        {tabs.map((tab) => (
          <TabsTrigger
            key={tab}
            value={tab}
            aria-controls="watch-sidebar-panel"
            className="flex-none font-semibold text-text-2 hover:bg-raised data-active:hover:bg-tab-on"
          >
            {LABELS[tab]}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
