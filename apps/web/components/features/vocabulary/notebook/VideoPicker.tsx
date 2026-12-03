import { ChevronsUpDown, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Item } from "@/components/ui/item";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import { useVideoSearch } from "@/hooks/useNotebook";
import { cn } from "@/lib/utils";
import VideoThumb from "./VideoThumb";

export const VIDEO_SEARCH_DEBOUNCE_MS = 250;

export interface PickedVideo {
  id: string;
  title: string;
  youtube_video_id: string;
}

export default function VideoPicker({
  id,
  value,
  onChange,
}: {
  id?: string;
  value: PickedVideo | null;
  onChange(video: PickedVideo | null): void;
}) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setSearch(draft.trim()), VIDEO_SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [draft]);
  const videos = useVideoSearch(search, open);
  const items = videos.data?.pages.flatMap((page) => page.items) ?? [];

  const pick = (video: PickedVideo | null) => {
    onChange(video);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button id={id} variant="outline" role="combobox" aria-expanded={open} className="h-[38px] w-full justify-start gap-2 bg-inset px-2 font-normal">
          {value ? (
            <>
              <VideoThumb id={value.id} youtubeVideoId={value.youtube_video_id} className="h-6" />
              <span className="truncate text-sm">{value.title}</span>
            </>
          ) : (
            <span className="text-sm text-text-3">Any video</span>
          )}
          <ChevronsUpDown aria-hidden="true" className="ml-auto size-4 text-text-3" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 gap-2 p-2" align="start" aria-label="Videos">
        <InputGroup className="h-9">
          <InputGroupAddon>
            <Search aria-hidden="true" className="size-4 text-text-3" />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            autoFocus
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            aria-label="Search videos"
            placeholder="Search by title or channel"
            className="text-sm"
          />
        </InputGroup>
        <div role="listbox" aria-label="Videos" className="flex max-h-72 flex-col gap-0.5 overflow-y-auto">
          {value && (
            <Item asChild size="xs" className="text-text-2 hover:bg-raised">
              <button type="button" role="option" aria-selected={false} onClick={() => pick(null)}>
                Any video
              </button>
            </Item>
          )}
          {videos.isPending
            ? Array.from({ length: 3 }, (_, k) => <Skeleton key={k} className="h-12 w-full" />)
            : items.map((video) => (
                <Item
                  key={video.id}
                  asChild
                  size="xs"
                  className={cn("flex-nowrap gap-2.5 text-left hover:bg-raised", value?.id === video.id && "bg-tab-on")}
                >
                  <button type="button" role="option" aria-selected={value?.id === video.id} onClick={() => pick(video)}>
                    <VideoThumb id={video.id} youtubeVideoId={video.youtube_video_id} className="h-9" />
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate text-sm">{video.title}</span>
                      {video.channel_name && <span className="truncate text-xs text-text-3">{video.channel_name}</span>}
                    </span>
                  </button>
                </Item>
              ))}
          {!videos.isPending && items.length === 0 && (
            <p className="px-2 py-3 text-sm text-text-3">{search ? `No videos match “${search}”.` : "No videos yet."}</p>
          )}
        </div>
        {videos.hasNextPage && (
          <Button variant="ghost" size="sm" disabled={videos.isFetchingNextPage} onClick={() => void videos.fetchNextPage()}>
            {videos.isFetchingNextPage ? "Loading…" : "Show more"}
          </Button>
        )}
      </PopoverContent>
    </Popover>
  );
}
