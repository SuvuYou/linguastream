"use client";

import { Puzzle } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useExtensionStatus, useSendFromEmbed } from "@/hooks/useAddVideo";
import { isTrustedClick } from "@/lib/extension/trusted";
import { languageName, sendMessage } from "@/lib/library/add-video";
import type { PreviewInfo, PreviewPlayer } from "./VideoPreview";

function ExtensionNote({ language }: { language: string }) {
  const status = useExtensionStatus(true);
  if (status.isPending) return null;
  if (status.data === "outdated")
    return (
      <p className="text-sm text-text-2">
        Your LinguaStream extension is out of date. Update it (or rebuild it and press reload on the extensions page), then
        open this dialog again.
      </p>
    );
  if (!status.data)
    return (
      <p className="text-sm text-text-2">
        Adding by link needs the LinguaStream extension in this browser. Without it, use <b>Paste transcript</b>.
      </p>
    );
  if (!status.data.signed_in)
    return (
      <p className="text-sm text-text-2">
        <Link href="/extension/connect" className="text-accent-text hover:underline">
          Connect the extension
        </Link>{" "}
        to add by link. The {languageName(language)} subtitles then come from the player above.
      </p>
    );
  return null;
}

export default function LinkTab({
  youtubeVideoId,
  info,
  language,
  player,
  onDone,
}: {
  youtubeVideoId: string | null;
  info: PreviewInfo | null;
  language: string;
  player: React.RefObject<PreviewPlayer | null>;
  onDone(): void;
}) {
  const send = useSendFromEmbed();
  const extension = useExtensionStatus(true).data;
  const result = send.data && sendMessage(send.data.state, language);
  const usable = typeof extension === "object" && extension !== null && extension.signed_in;
  const ready = youtubeVideoId !== null && info?.status === "ready" && usable;

  const add = (event: React.MouseEvent) => {
    if (!isTrustedClick(event.nativeEvent) || !youtubeVideoId) return;
    const preview = player.current;
    const started = preview && !preview.playing;
    if (started) preview.startMuted();
    send.mutate(youtubeVideoId, {
      onSettled: () => {
        if (started) player.current?.pause();
      },
      onSuccess: ({ state }) => {
        if (sendMessage(state, language).done) onDone();
      },
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <ExtensionNote language={language} />
      <p className="flex items-start gap-2 rounded-xl bg-raised px-3 py-2.5 text-[13px] text-text-2">
        <Puzzle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        <span>
          Faster with the extension: open the video on YouTube and press <b>Send to LinguaStream</b>.
        </span>
      </p>
      {result && !result.done && (
        <p role="alert" className="text-sm text-text-2">
          {result.text}
          {send.data?.state === "signed-out" && (
            <>
              {" "}
              <Link href="/extension/connect" className="text-accent-text hover:underline">
                Connect it
              </Link>
            </>
          )}
        </p>
      )}
      <Button className="self-end" disabled={!ready || send.isPending} onClick={add}>
        {send.isPending ? "Adding…" : "Add and prepare"}
      </Button>
    </div>
  );
}
