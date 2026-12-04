"use client";

import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

const THEMES = [
  ["light", "Light"],
  ["dark", "Dark"],
  ["system", "System"],
] as const;

const subscribe = () => () => {};

export default function ThemeRow() {
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  return (
    <div className="flex items-center gap-4 border-b border-border px-4 py-3.5 last:border-b-0">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <b id="theme-label" className="text-sm font-semibold">
          Theme
        </b>
        <span className="text-[13px] text-text-2">System follows your device.</span>
      </div>
      <ToggleGroup
        type="single"
        aria-labelledby="theme-label"
        value={mounted ? (theme ?? "dark") : ""}
        onValueChange={(next) => next && setTheme(next)}
      >
        {THEMES.map(([value, label]) => (
          <ToggleGroupItem key={value} value={value}>
            {label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  );
}
