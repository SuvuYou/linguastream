import type { WordStatus } from "@linguastream/contracts";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { STATUS_CYCLE, STATUS_LABELS } from "@/lib/watch/words";
import { STATUS_DOT } from "./status";

export default function StatusItems({ current, onPick }: { current?: WordStatus; onPick(status: WordStatus): void }) {
  return STATUS_CYCLE.map((status) => (
    <DropdownMenuItem key={status} onSelect={() => onPick(status)} aria-current={status === current || undefined}>
      <span aria-hidden="true" className={cn("size-2 rounded-full", STATUS_DOT[status])} />
      {STATUS_LABELS[status]}
    </DropdownMenuItem>
  ));
}
