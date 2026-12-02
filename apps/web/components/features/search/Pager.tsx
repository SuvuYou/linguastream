import { ChevronLeft, ChevronRight } from "lucide-react";
import { pageSlots } from "@/lib/search/pages";
import { cn } from "@/lib/utils";

const PAGE_BUTTON =
  "flex h-8 min-w-8 items-center justify-center rounded-md px-1.5 font-mono text-xs tabular-nums text-text-2 transition-colors hover:bg-raised hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-40";

export default function Pager({ page, count, onChange }: { page: number; count: number; onChange(page: number): void }) {
  if (count <= 1) return null;
  return (
    <nav aria-label="Pages" className="flex items-center gap-0.5">
      <button type="button" aria-label="Previous page" disabled={page === 0} onClick={() => onChange(page - 1)} className={PAGE_BUTTON}>
        <ChevronLeft aria-hidden="true" className="size-4" />
      </button>
      {pageSlots(page, count).map((slot, k) =>
        slot === "gap" ? (
          <span key={`gap-${k}`} aria-hidden="true" className="w-6 text-center">
            …
          </span>
        ) : (
          <button
            key={slot}
            type="button"
            aria-label={`Page ${slot + 1}`}
            aria-current={slot === page ? "page" : undefined}
            onClick={() => onChange(slot)}
            className={cn(PAGE_BUTTON, slot === page && "bg-tab-on font-semibold text-accent-text hover:bg-tab-on hover:text-accent-text")}
          >
            {slot + 1}
          </button>
        ),
      )}
      <button type="button" aria-label="Next page" disabled={page === count - 1} onClick={() => onChange(page + 1)} className={PAGE_BUTTON}>
        <ChevronRight aria-hidden="true" className="size-4" />
      </button>
    </nav>
  );
}
