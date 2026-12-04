"use client";

import type { CasePhrase, LineGrammar } from "@linguastream/contracts";
import { Fragment } from "react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useLineGrammar } from "@/hooks/useLineGrammar";
import {
  ARTICLE_COLUMNS,
  CASE_ORDER,
  CASES,
  DEFINITE,
  GENDERS,
  INDEFINITE,
  articleColumn,
  caseExplanation,
  grammarSegments,
  verbLabel,
  verbShortLabel,
} from "@/lib/watch/breakdown";
import { cn } from "@/lib/utils";

type GrammarWord = LineGrammar["words"][number];

function Label({ children, colour }: { children: React.ReactNode; colour?: string }) {
  return (
    <span aria-hidden="true" style={{ color: colour }} className="text-[0.45em] leading-none font-bold tracking-wide whitespace-nowrap text-text-2">
      {children}
    </span>
  );
}

function Word({ word }: { word: GrammarWord }) {
  if (!word.gender) return word.text;
  return (
    <span
      data-gender={word.gender}
      style={{ textDecorationColor: GENDERS[word.gender].colour }}
      className="underline decoration-[3px] underline-offset-[6px]"
    >
      {word.text}
    </span>
  );
}

function ArticleTable({ caption, rows, phrase }: { caption: string; rows: typeof DEFINITE; phrase: CasePhrase }) {
  const column = articleColumn(phrase);
  return (
    <Table aria-label={caption} className="text-[13px]">
      <TableHeader>
        <TableRow className="border-border hover:bg-transparent">
          <TableHead className="h-7 px-1.5 text-[11px] text-text-3">{caption}</TableHead>
          {ARTICLE_COLUMNS.map((name) => (
            <TableHead key={name} className="h-7 px-1.5 text-[11px] text-text-3">
              {name.slice(0, 4)}.
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {CASE_ORDER.map((grammarCase) => (
          <TableRow key={grammarCase} className="border-border hover:bg-transparent">
            <TableHead scope="row" style={{ color: CASES[grammarCase].colour }} className="h-7 px-1.5 text-[11px] font-bold">
              {CASES[grammarCase].short}
            </TableHead>
            {rows[grammarCase].map((article, k) => {
              const here = grammarCase === phrase.case && (column === null || column === k);
              return (
                <TableCell
                  key={k}
                  aria-current={here ? "true" : undefined}
                  className={cn("px-1.5 py-1", here && "rounded-sm bg-[#F5F25B] font-semibold text-black")}
                >
                  {article}
                </TableCell>
              );
            })}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function PhraseChip({ phrase, words, language }: { phrase: CasePhrase; words: GrammarWord[]; language: string }) {
  const style = CASES[phrase.case];
  const explanation = caseExplanation(phrase);
  return (
    <span className="flex flex-col items-center gap-1">
      <Label colour={style.colour}>{phrase.solid ? style.short : `${style.short}?`}</Label>
      <Popover>
        <Tooltip>
          <TooltipTrigger asChild>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                aria-label={`${words.map((w) => w.text).join(" ")}: ${explanation}. Show the article table`}
                data-case={phrase.case}
                data-solid={phrase.solid ? "" : undefined}
                style={phrase.solid ? { background: style.colour } : { borderColor: style.colour, background: `${style.colour}33` }}
                className={cn(
                  "h-auto rounded-md px-2 py-0.5 text-[1em] font-[inherit] text-white hover:text-white hover:brightness-110",
                  !phrase.solid && "border-2 border-dashed",
                )}
              >
                <span lang={language}>
                  {words.map((word, k) => (
                    <Fragment key={word.i}>
                      {k > 0 && " "}
                      <Word word={word} />
                    </Fragment>
                  ))}
                </span>
              </Button>
            </PopoverTrigger>
          </TooltipTrigger>
          <TooltipContent side="top" sideOffset={6} className="max-w-[280px] text-[13px]">
            {explanation}
          </TooltipContent>
        </Tooltip>
        <PopoverContent side="top" align="center" className="w-auto gap-3">
          <p className="text-[13px] text-text-2">{explanation}</p>
          <ArticleTable caption="the" rows={DEFINITE} phrase={phrase} />
          <ArticleTable caption="a" rows={INDEFINITE} phrase={phrase} />
        </PopoverContent>
      </Popover>
    </span>
  );
}

export default function GrammarLine({ videoId, index, language }: { videoId: string; index: number; language: string }) {
  const grammar = useLineGrammar(videoId, index);
  if (grammar.isPending)
    return (
      <p role="status" className="rounded-md bg-glass px-4 py-1 text-base text-text-2 backdrop-blur-[16px]">
        Reading the grammar…
      </p>
    );
  if (grammar.isError)
    return (
      <p role="alert" className="flex items-center gap-2 rounded-md bg-glass px-4 py-1 text-base text-text-2 backdrop-blur-[16px]">
        Couldn&apos;t analyse this line.
        <Button variant="link" className="h-auto p-0 text-base text-accent-text" onClick={() => void grammar.refetch()}>
          Try again
        </Button>
      </p>
    );
  const segments = grammarSegments(grammar.data);
  return (
    <div
      role="group"
      aria-label="Grammar of this line"
      data-grammar-line=""
      className="flex flex-wrap items-end justify-center gap-x-[0.3em] gap-y-2 rounded-xl bg-glass px-4 py-2 backdrop-blur-[16px]"
    >
      {segments.length === 0 && <span className="text-text-2">No words to analyse in this line.</span>}
      {segments.map((segment) =>
        segment.kind === "phrase" ? (
          <PhraseChip key={`p${segment.words[0]!.i}`} phrase={segment.phrase} words={segment.words} language={language} />
        ) : (
          <span key={`w${segment.word.i}`} className="flex flex-col items-center gap-1">
            {segment.verb ? (
              <Label colour="#7DD3FC">{verbShortLabel(segment.verb)}</Label>
            ) : segment.particleOf ? (
              <Label colour="#7DD3FC">particle</Label>
            ) : null}
            <span
              lang={language}
              data-verb={segment.verb ? "" : undefined}
              data-particle={segment.particleOf ? "" : undefined}
              title={
                segment.verb
                  ? `Finite verb: ${verbLabel(segment.verb)}`
                  : segment.particleOf
                    ? `Particle of “${grammar.data.words.find((w) => w.i === segment.particleOf!.i)?.text ?? "the verb"}”`
                    : undefined
              }
              className={cn("px-0.5 py-0.5", (segment.verb?.particle != null || segment.particleOf) && "underline decoration-[#7DD3FC] decoration-dotted decoration-2 underline-offset-[6px]")}
            >
              {segment.verb?.stem && segment.verb.ending ? (
                <>
                  {segment.verb.stem}
                  <span data-ending="" className="text-[#7DD3FC]">
                    {segment.verb.ending}
                  </span>
                </>
              ) : (
                <Word word={segment.word} />
              )}
            </span>
          </span>
        ),
      )}
    </div>
  );
}
