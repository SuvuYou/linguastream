"use client";

import { useState } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { HOVER_DELAY_MS } from "@/hooks/useHoverTip";

export default function WordHoverTip({
  word,
  text,
  language,
  suppressed = false,
  children,
}: {
  word: string;
  text: string | undefined;
  language: string;
  suppressed?: boolean;
  children: React.ReactElement;
}) {
  const [open, setOpen] = useState(false);
  if (!text) return children;
  return (
    <Tooltip open={open && !suppressed} onOpenChange={setOpen} delayDuration={HOVER_DELAY_MS} disableHoverableContent>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent
        side="top"
        sideOffset={6}
        className="pointer-events-none max-w-[280px] rounded-[10px] px-2.5 py-1.5 text-[13px] font-medium [&>svg]:hidden"
      >
        <span lang={language}>{word}</span> · {text}
      </TooltipContent>
    </Tooltip>
  );
}
