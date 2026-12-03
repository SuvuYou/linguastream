"use client";

import { youtubeVideoIdFromLink } from "@linguastream/contracts";
import { Plus } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useUser } from "@/hooks/useUser";
import { languageName } from "@/lib/library/add-video";
import FoundVideo from "./FoundVideo";
import LinkTab from "./LinkTab";
import PasteTab from "./PasteTab";
import VideoPreview, { type PreviewInfo, type PreviewPlayer } from "./VideoPreview";

function AddVideoForm({ onDone }: { onDone(): void }) {
  const language = useUser().data?.learning_language ?? "de";
  const [link, setLink] = useState("");
  const [info, setInfo] = useState<PreviewInfo | null>(null);
  const player = useRef<PreviewPlayer | null>(null);
  const videoId = youtubeVideoIdFromLink(link);

  return (
    <Tabs defaultValue="link" className="gap-4">
      <TabsList aria-label="How to add it">
        <TabsTrigger value="link">YouTube link</TabsTrigger>
        <TabsTrigger value="paste">Paste transcript</TabsTrigger>
      </TabsList>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="add-video-link">Link to a {languageName(language)} video</Label>
        <Input
          id="add-video-link"
          value={link}
          onChange={(event) => setLink(event.target.value)}
          placeholder="https://www.youtube.com/watch?v=…"
          autoComplete="off"
        />
        {link.trim() && !videoId && (
          <p role="alert" className="text-sm text-text-2">
            That isn&apos;t a YouTube video link.
          </p>
        )}
      </div>
      {videoId && (
        <>
          <VideoPreview youtubeVideoId={videoId} onInfo={setInfo} playerRef={player} />
          {info && <FoundVideo info={info} language={language} />}
        </>
      )}
      <TabsContent value="link">
        <LinkTab youtubeVideoId={videoId} info={videoId ? info : null} language={language} player={player} onDone={onDone} />
      </TabsContent>
      <TabsContent value="paste">
        <PasteTab youtubeVideoId={videoId} info={videoId ? info : null} onDone={onDone} />
      </TabsContent>
    </Tabs>
  );
}

export default function AddVideoDialog() {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus aria-hidden="true" className="size-4" /> Add video
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogTitle>Add a video</DialogTitle>
        <DialogDescription className="sr-only">Add a YouTube video by its link, or paste its transcript.</DialogDescription>
        {open && (
          <AddVideoForm onDone={() => setOpen(false)} />
        )}
      </DialogContent>
    </Dialog>
  );
}
