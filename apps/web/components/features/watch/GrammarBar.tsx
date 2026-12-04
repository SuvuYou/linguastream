"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { useLineGrammar } from "@/hooks/useLineGrammar";
import { CASE_ORDER, CASES, GENDERS, grammarSummary } from "@/lib/watch/breakdown";

export interface GrammarBarProps {
  videoId: string;
  index: number | null;
  onToggle(): void;
}

function Legend() {
  return (
    <div className="flex flex-col gap-2 text-xs text-text-2">
      <ul aria-label="Cases" className="flex flex-wrap gap-x-3 gap-y-1">
        {CASE_ORDER.map((grammarCase) => (
          <li key={grammarCase} className="flex items-center gap-1.5">
            <span aria-hidden="true" style={{ background: CASES[grammarCase].colour }} className="size-2.5 rounded-xs" />
            {CASES[grammarCase].name}
          </li>
        ))}
      </ul>
      <ul aria-label="Genders" className="flex flex-wrap gap-x-3 gap-y-1">
        {Object.values(GENDERS).map((gender) => (
          <li key={gender.article} className="flex items-center gap-1.5">
            <span aria-hidden="true" style={{ background: gender.colour }} className="h-[3px] w-3 rounded-full" />
            {gender.article} · {gender.name}
          </li>
        ))}
      </ul>
      <p>Dashed chips marked ? come from the parser and are sometimes wrong. Click a chip for the article table.</p>
    </div>
  );
}

export default function GrammarBar({ videoId, index, onToggle }: GrammarBarProps) {
  const grammar = useLineGrammar(videoId, index);
  const open = index !== null;
  return (
    <section aria-label="Grammar in this line" className="mx-2 mb-2 flex flex-col gap-2 rounded-xl bg-raised px-3 py-2.5">
      <Button
        variant="ghost"
        aria-expanded={open}
        onClick={onToggle}
        className="h-auto justify-start gap-2.5 px-1 py-0.5 text-left text-foreground hover:bg-transparent"
      >
        <b className="text-[13px]">Grammar in this line</b>
        <span className="min-w-0 truncate text-xs font-normal text-text-3">
          {!open ? (
            <>
              Breakdown <Kbd className="ml-0.5">G</Kbd>
            </>
          ) : grammar.data ? (
            grammarSummary(grammar.data)
          ) : grammar.isError ? (
            "Couldn't analyse this line"
          ) : (
            "Reading…"
          )}
        </span>
        {open ? <ChevronDown className="ml-auto text-text-3" /> : <ChevronUp className="ml-auto text-text-3" />}
      </Button>
      {open && <Legend />}
    </section>
  );
}
