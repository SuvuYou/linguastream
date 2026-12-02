import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  Pagination,
  PaginationButton,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
} from "@/components/ui/pagination";
import { pageSlots } from "@/lib/search/pages";

export default function Pager({ page, count, onChange }: { page: number; count: number; onChange(page: number): void }) {
  if (count <= 1) return null;
  return (
    <Pagination aria-label="Pages" className="w-auto">
      <PaginationContent>
        <PaginationItem>
          <PaginationButton aria-label="Previous page" disabled={page === 0} onClick={() => onChange(page - 1)}>
            <ChevronLeft aria-hidden="true" />
          </PaginationButton>
        </PaginationItem>
        {pageSlots(page, count).map((slot, k) => (
          <PaginationItem key={slot === "gap" ? `gap-${k}` : slot}>
            {slot === "gap" ? (
              <PaginationEllipsis />
            ) : (
              <PaginationButton aria-label={`Page ${slot + 1}`} isActive={slot === page} onClick={() => onChange(slot)}>
                {slot + 1}
              </PaginationButton>
            )}
          </PaginationItem>
        ))}
        <PaginationItem>
          <PaginationButton aria-label="Next page" disabled={page === count - 1} onClick={() => onChange(page + 1)}>
            <ChevronRight aria-hidden="true" />
          </PaginationButton>
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}
