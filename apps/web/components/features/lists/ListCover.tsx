import type { WordList } from "@linguastream/contracts";
import { MoreHorizontal } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export default function ListCover({
  list,
  onEdit,
  onDelete,
}: {
  list: WordList;
  onEdit(): void;
  onDelete(): void;
}) {
  return (
    <li className="relative">
      <Link
        href={`/dashboard/vocabulary?list=${list.id}`}
        className="flex flex-col gap-2.5 rounded-md text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
      >
        <span
          style={{ background: `linear-gradient(160deg, ${list.color} 0%, color-mix(in srgb, ${list.color} 75%, #000) 100%)` }}
          className="relative flex aspect-[3/4] flex-col justify-end gap-1.5 rounded-[6px_14px_14px_6px] pt-5 pr-4 pb-4 pl-6 text-[#111] shadow-[0_14px_30px_rgba(0,0,0,0.4)]"
        >
          <span aria-hidden="true" className="absolute inset-y-0 left-0 w-3 rounded-l-[6px] bg-black/22" />
          <span
            aria-hidden="true"
            className="absolute top-4 left-[26px] flex size-[34px] items-center justify-center rounded-md bg-white/85 text-base font-bold"
          >
            {list.icon}
          </span>
          <b className="text-base">{list.name}</b>
          {list.description && <span className="line-clamp-3 text-[13px]">{list.description}</span>}
        </span>
        <span className="flex justify-between text-[13px] text-text-3">
          <span>{count(list.words, "word", "words")}</span>
          <span>{list.due > 0 ? `${list.due} due` : "nothing due"}</span>
        </span>
      </Link>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Actions for ${list.name}`}
            className="absolute top-2 right-2 text-[#111]/70 hover:bg-black/10 hover:text-[#111] aria-expanded:bg-black/10 aria-expanded:text-[#111]"
          >
            <MoreHorizontal aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {list.due > 0 ? (
            <DropdownMenuItem asChild>
              <Link href={`/dashboard/study?list=${list.id}`}>Review this list</Link>
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem disabled>Review this list (nothing due)</DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={onEdit}>Edit</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={onDelete}>
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}
