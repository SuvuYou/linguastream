import type { NotebookPage } from "@linguastream/contracts";
import Pager from "@/components/features/search/Pager";

export default function NotebookFooter({ data, onPage }: { data: NotebookPage; onPage(page: number): void }) {
  const pageCount = Math.ceil(data.total / data.page_size);
  const from = data.page * data.page_size + 1;
  return (
    <div className="flex flex-wrap items-center gap-3">
      <span className="mr-auto font-mono text-[13px] text-text-3 tabular-nums">
        {pageCount > 1
          ? `${from}–${from + data.items.length - 1} of ${data.total} words`
          : `${data.total} ${data.total === 1 ? "word" : "words"}`}
      </span>
      <Pager page={data.page} count={pageCount} onChange={onPage} />
    </div>
  );
}
