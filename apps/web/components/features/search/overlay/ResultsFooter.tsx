import Pager from "@/components/features/search/Pager";
import { Kbd } from "@/components/ui/kbd";

export default function ResultsFooter({
  page,
  pageSize,
  total,
  shown,
  onPage,
}: {
  page: number;
  pageSize: number;
  total: number;
  shown: number;
  onPage(page: number): void;
}) {
  const pageCount = Math.ceil(total / pageSize);
  const from = page * pageSize + 1;
  return (
    <footer className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border px-4 py-2 text-xs text-text-3">
      <span>
        <Kbd>↑↓</Kbd> move
      </span>
      <span>
        <Kbd>↵</Kbd> open
      </span>
      <span>
        <Kbd>⌘↵</Kbd> make card
      </span>
      <span className="ml-auto font-mono tabular-nums">
        {pageCount > 1 ? `${from}–${from + shown - 1} of ${total}` : `${total} ${total === 1 ? "clip" : "clips"}`}
      </span>
      <Pager page={page} count={pageCount} onChange={onPage} />
    </footer>
  );
}
