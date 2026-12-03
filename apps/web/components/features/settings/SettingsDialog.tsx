"use client";

import { SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import SubtitleStyleSettings from "./SubtitleStyleSettings";
import WordColoursSettings from "./WordColoursSettings";

const SECTIONS = [
  { id: "word-colours", label: "Word colours" },
  { id: "subtitles", label: "Subtitles" },
] as const;

export default function SettingsDialog() {
  const [section, setSection] = useState<(typeof SECTIONS)[number]["id"]>("word-colours");

  return (
    <Dialog>
      <DialogTrigger
        aria-label="Settings"
        className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-raised text-foreground transition-colors hover:bg-raised-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <SlidersHorizontal className="size-5" />
      </DialogTrigger>
      <DialogContent className="flex max-h-[min(720px,calc(100dvh-4rem))] gap-0 overflow-hidden rounded-[22px] bg-panel p-0 sm:max-w-[880px] max-[600px]:inset-0 max-[600px]:max-h-none max-[600px]:max-w-none max-[600px]:translate-x-0 max-[600px]:translate-y-0 max-[600px]:flex-col max-[600px]:rounded-none">
        <nav
          aria-label="Settings sections"
          className="flex w-[220px] shrink-0 flex-col gap-1 border-r border-border p-4 max-[600px]:w-full max-[600px]:flex-row max-[600px]:items-center max-[600px]:border-r-0 max-[600px]:border-b"
        >
          <DialogTitle className="px-2.5 pb-3 text-xl font-bold max-[600px]:pb-0">Settings</DialogTitle>
          <DialogDescription className="sr-only">Change how LinguaStream looks and behaves.</DialogDescription>
          {SECTIONS.map(({ id, label }) => (
            <Button
              key={id}
              variant="ghost"
              aria-current={section === id ? "page" : undefined}
              onClick={() => setSection(id)}
              className="h-9 justify-start rounded-md px-2.5 text-sm text-text-2 aria-[current=page]:bg-tab-on aria-[current=page]:font-semibold aria-[current=page]:text-accent-text max-[600px]:hidden"
            >
              {label}
            </Button>
          ))}
        </nav>
        <div className="min-w-0 flex-1 overflow-y-auto p-6 pr-14 max-[600px]:p-4">
          {section === "word-colours" && <WordColoursSettings />}
          {section === "subtitles" && <SubtitleStyleSettings />}
        </div>
      </DialogContent>
    </Dialog>
  );
}
