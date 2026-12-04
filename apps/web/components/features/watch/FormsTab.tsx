"use client";

import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import type { Declension, FormCell, FormSection, FormsView, NounCell } from "@/lib/watch/forms";
import { Source } from "./WordExtras";

const HERE_ROW = "bg-cur-row shadow-[inset_2px_0_0_var(--primary)]";

function HereTag() {
  return (
    <span className="shrink-0 rounded-xs bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground">
      In this sentence
    </span>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-2">
      <h4 className="px-1 text-xs font-semibold text-text-3">{title}</h4>
      {children}
    </section>
  );
}

function KeyForms({ cells, language }: { cells: FormCell[]; language: string }) {
  return (
    <div className="grid grid-cols-3 gap-1.5">
      {cells.map((c) => (
        <div
          key={c.label}
          data-here={c.here || undefined}
          className={`flex min-w-0 flex-col gap-0.5 rounded-xl px-3 py-2.5 ${c.here ? HERE_ROW : "bg-raised"}`}
        >
          <span className="text-[11px] text-text-3">{c.label}</span>
          <b lang={language} className="text-[15px] font-semibold break-words">
            {c.forms.join(" / ")}
          </b>
          {c.here && <span className="sr-only">In this sentence</span>}
        </div>
      ))}
    </div>
  );
}

function Rows({ rows, language }: { rows: FormCell[]; language: string }) {
  return (
    <div className="flex flex-col overflow-hidden rounded-xl bg-raised">
      {rows.map((row) => (
        <div
          key={row.label}
          data-here={row.here || undefined}
          className={`grid grid-cols-[112px_minmax(0,1fr)_auto] items-center gap-2 border-t border-border px-3 py-2 text-sm first:border-t-0 ${row.here ? HERE_ROW : ""}`}
        >
          <span className="text-text-3">{row.label}</span>
          <span lang={language}>{row.forms.join(" / ")}</span>
          {row.here ? <HereTag /> : <span />}
        </div>
      ))}
    </div>
  );
}

function Sections({ sections, language }: { sections: FormSection[]; language: string }) {
  return sections.map((s) => (
    <Group key={s.title} title={s.title}>
      <Rows rows={s.rows} language={language} />
    </Group>
  ));
}

function Fold({
  label,
  hint,
  defaultOpen,
  children,
}: {
  label: string;
  hint: string;
  defaultOpen: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Collapsible open={open} onOpenChange={setOpen} className="flex flex-col gap-4">
      <CollapsibleTrigger asChild>
        <Button variant="ghost" className="h-auto w-full justify-start gap-2 px-3 py-2.5 text-[13px] font-normal text-text-2">
          <ChevronDown className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden="true" />
          <span>{label}</span>
          <span className="truncate text-text-3">{hint}</span>
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="flex flex-col gap-4">{children}</CollapsibleContent>
    </Collapsible>
  );
}

function NounForm({ cell, language }: { cell: NounCell; language: string }) {
  return (
    <span lang={language} data-here={cell.here || undefined} className={`flex flex-col gap-1 border-t border-border px-3 py-2 ${cell.here ? HERE_ROW : ""}`}>
      {cell.forms.length ? (
        <span>
          {cell.article && <span className="text-text-3">{cell.article} </span>}
          {cell.forms.join(" / ")}
        </span>
      ) : (
        <span className="text-text-3">—</span>
      )}
      {cell.here && <HereTag />}
    </span>
  );
}

const DECLENSIONS: Declension[] = ["strong", "weak", "mixed"];
const COLUMN_LABELS = ["masc.", "fem.", "neut.", "plural"];

function DeclensionTable({ view, language }: { view: Extract<FormsView, { kind: "adjective" }>; language: string }) {
  const [type, setType] = useState<Declension>("strong");
  return (
    <div className="flex flex-col gap-2">
      <ToggleGroup
        type="single"
        value={type}
        onValueChange={(value) => value && setType(value as Declension)}
        aria-label="Declension"
      >
        {DECLENSIONS.map((d) => (
          <ToggleGroupItem key={d} value={d}>
            {d}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <div role="table" aria-label={`${type} declension`} className="grid grid-cols-[88px_repeat(4,minmax(0,1fr))] overflow-hidden rounded-xl bg-raised text-sm">
        <span />
        {COLUMN_LABELS.map((label) => (
          <span key={label} className="px-2 py-2 text-[11px] text-text-3">
            {label}
          </span>
        ))}
        {view.declension[type].map((row) => [
          <span key={row.label} className="border-t border-border px-3 py-2 text-text-3">
            {row.label}
          </span>,
          ...row.cells.map((c) => (
            <span key={`${row.label}-${c.label}`} lang={language} className="border-t border-border px-2 py-2 break-words">
              {c.forms.join(" / ") || "—"}
            </span>
          )),
        ])}
      </div>
    </div>
  );
}

function Body({ view, language }: { view: FormsView; language: string }) {
  switch (view.kind) {
    case "verb":
      return (
        <>
          {view.key.length > 0 && <KeyForms cells={view.key} language={language} />}
          <Sections sections={view.sections} language={language} />
          {view.more.length > 0 && (
            <Fold
              label="More forms"
              hint={view.more.map((s) => s.title).join(" · ")}
              defaultOpen={view.more.some((s) => s.rows.some((r) => r.here))}
            >
              <Sections sections={view.more} language={language} />
            </Fold>
          )}
        </>
      );
    case "noun":
      return (
        <>
          <Group title="Declension">
            <div className="grid grid-cols-[96px_minmax(0,1fr)_minmax(0,1fr)] overflow-hidden rounded-xl bg-raised text-sm">
              <span />
              <span className="px-3 py-2 text-[11px] text-text-3">Singular</span>
              <span className="px-3 py-2 text-[11px] text-text-3">Plural</span>
              {view.rows.map((row) => [
                <span key={row.label} className="border-t border-border px-3 py-2 text-text-3">
                  {row.label}
                </span>,
                <NounForm key={`${row.label}-s`} cell={row.singular} language={language} />,
                <NounForm key={`${row.label}-p`} cell={row.plural} language={language} />,
              ])}
            </div>
          </Group>
          {view.diminutives.length > 0 && (
            <Group title="Diminutive">
              <Rows rows={[{ label: "neuter", forms: view.diminutives.map((d) => `das ${d}`), here: false }]} language={language} />
            </Group>
          )}
        </>
      );
    case "adjective":
      return (
        <>
          <KeyForms cells={view.key} language={language} />
          {view.beforeNoun.length > 0 && (
            <Group title="Before a noun">
              <Rows rows={view.beforeNoun} language={language} />
            </Group>
          )}
          <Fold label="Show declension" hint="strong · weak · mixed, all cases" defaultOpen={false}>
            <DeclensionTable view={view} language={language} />
          </Fold>
        </>
      );
    case "list":
      return <Rows rows={view.rows} language={language} />;
  }
}

export default function FormsTab({ view, language }: { view: FormsView; language: string }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    root.current?.querySelector("[data-here]")?.scrollIntoView?.({ block: "nearest" });
  }, [view]);
  return (
    <div ref={root} className="flex min-h-full flex-col gap-4">
      <Body view={view} language={language} />
      <Source />
    </div>
  );
}
