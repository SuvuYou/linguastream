import { formatTime } from "@/lib/watch/lines";
import { languageName, subtitleCheck } from "@/lib/library/add-video";
import type { PreviewInfo } from "./VideoPreview";

export default function FoundVideo({ info, language }: { info: PreviewInfo; language: string }) {
  if (info.status === "loading") return <p className="text-sm text-text-3">Looking the video up…</p>;
  if (info.status === "unavailable")
    return (
      <p role="alert" className="text-sm text-text-2">
        This video isn&apos;t available. Check the link.
      </p>
    );
  if (info.status === "not-embeddable")
    return (
      <p role="alert" className="text-sm text-text-2">
        This video doesn&apos;t allow embedding, so it can&apos;t be added.
      </p>
    );
  const check = info.languages === undefined ? null : subtitleCheck(info.languages, language);
  const name = languageName(language);
  const subtitles =
    check === null ? "checking subtitles…" : check === "found" ? `${name} subtitles found` : check === "missing" ? `No ${name} subtitles` : "subtitles are checked when you add it";
  return (
    <div className="flex items-center gap-3 rounded-xl bg-raised px-3 py-2.5">
      <span className="flex min-w-0 flex-col gap-0.5">
        <b className="truncate text-sm">{info.title || "Untitled video"}</b>
        <span className="text-[13px] text-text-3">
          {[info.author, info.durationMs !== null ? formatTime(info.durationMs) : null, subtitles].filter(Boolean).join(" · ")}
        </span>
      </span>
      {check !== "missing" && (
        <span className="ml-auto flex shrink-0 items-center gap-1.5 text-xs text-text-2">
          <i aria-hidden="true" className="size-2 rounded-full bg-known" />
          Can be added
        </span>
      )}
    </div>
  );
}
