import type { NotebookSort } from "@linguastream/contracts";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const SORTS: [NotebookSort, string][] = [
  ["newest", "Newest first"],
  ["frequent", "Most frequent first"],
  ["az", "A–Z"],
];

export default function SortSelect({ value, onChange }: { value: NotebookSort; onChange(sort: NotebookSort): void }) {
  return (
    <Select value={value} onValueChange={(sort) => onChange(sort as NotebookSort)}>
      <SelectTrigger aria-label="Sort" size="sm" className="h-9 min-w-44">
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end">
        {SORTS.map(([sort, label]) => (
          <SelectItem key={sort} value={sort}>
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
