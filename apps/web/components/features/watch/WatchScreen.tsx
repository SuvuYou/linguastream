"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { useCallback, useEffect, useRef, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import ProcessingToasts from "@/components/features/processing/ProcessingToasts";
import { Sonner } from "@/components/ui/sonner";
import { useLineEnd } from "@/hooks/useLineEnd";
import { useLineWindows } from "@/hooks/useLineWindows";
import { useReadingPause } from "@/hooks/useReadingPause";
import { useLineActions } from "@/hooks/useSavedLines";
import { usePreferences, useUpdatePreferences } from "@/hooks/usePreferences";
import { useWordColourVariables } from "@/hooks/useWordColourVariables";
import { useShortcuts } from "@/hooks/useShortcuts";
import { useVideo } from "@/hooks/useVideo";
import { useRefreshOnProcessing } from "@/hooks/useVideoActions";
import { useVideoPlayer } from "@/hooks/useVideoPlayer";
import { useFetchWordUses, useWordPack, useWordTranslations } from "@/hooks/useWords";
import { ApiRequestError } from "@/lib/api/client";
import { nextLoop, type AbLoop } from "@/lib/watch/ab-loop";
import { lineTargets, type LineTargets } from "@/lib/watch/lines";
import { createPlaybackClock } from "@/lib/watch/playback-clock";
import type {
  Line,
  LineEnd,
  SubtitleVisibility,
  VideoDetail,
} from "@linguastream/contracts";
import ControlBar from "./ControlBar";
import { LINE_END_MODES } from "./PlayerSettingsMenu";
import SidebarTabs, { type SidebarTab } from "./SidebarTabs";
import TranscriptPanel, { trackState } from "./TranscriptPanel";
import TranslateButton from "./TranslateButton";
import { useWordPopup } from "./useWordPopup";
import VideoStage from "./VideoStage";
import SearchOverlay from "@/components/features/search/overlay/SearchOverlay";
import WatchHeader from "./WatchHeader";
import WordsPanel from "./WordsPanel";

const LINE_KEYS: Record<string, keyof LineTargets> = {
  KeyA: "previous",
  KeyS: "repeat",
  KeyD: "next",
};

function Layout({
  header,
  stage,
  side,
}: {
  header: React.ReactNode;
  stage: React.ReactNode;
  side: React.ReactNode;
}) {
  return (
    <div className="@container h-dvh bg-background text-foreground">
      <div className="flex h-full flex-col">
        {header}
        <div className="flex min-h-0 flex-1 flex-col gap-4 px-5 pb-4 @min-[960px]:flex-row @max-[600px]:gap-0 @max-[600px]:px-0 @max-[600px]:pb-0">
          <section
            aria-label="Video"
            className="flex min-w-0 shrink-0 flex-col gap-3 @min-[960px]:flex-1 @max-[600px]:gap-0"
          >
            {stage}
          </section>
          <div className="flex min-h-0 flex-1 flex-col @min-[960px]:w-[clamp(360px,30cqi,460px)] @min-[960px]:flex-none">
            {side}
          </div>
        </div>
      </div>
      <Sonner position="bottom-center" />
      <SearchOverlay />
      <ProcessingToasts placement="bottom-right" />
    </div>
  );
}

function CenteredMessage({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex h-dvh flex-col items-center justify-center gap-4 bg-background px-6 text-center">
      <div className="flex flex-col gap-1">
        <h1 className="text-base font-semibold">{title}</h1>
        <p className="text-sm text-text-3">{body}</p>
      </div>
      <Link
        href="/dashboard/personal"
        className="inline-flex h-10 items-center gap-2 rounded-lg bg-raised-2 px-4 text-sm transition-colors hover:bg-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <ArrowLeft className="size-4" /> Back to library
      </Link>
    </div>
  );
}

function LoadingScreen() {
  return (
    <Layout
      header={
        <div className="flex items-center gap-4 px-5 py-2.5" aria-hidden="true">
          <Skeleton className="size-10 rounded-lg" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-3 w-40" />
          </div>
        </div>
      }
      stage={<Skeleton className="aspect-video w-full rounded-3xl" />}
      side={<Skeleton className="min-h-40 flex-1 rounded-3xl" />}
    />
  );
}

function Watch({ video, startMs, word }: { video: VideoDetail; startMs: number; word: string | null }) {
  useRefreshOnProcessing(video.id);
  const [clock] = useState(() => createPlaybackClock(startMs));
  const hostRef = useRef<HTMLDivElement>(null);
  const player = useVideoPlayer(
    hostRef,
    video.youtube_video_id,
    startMs,
    clock,
  );
  const lines = useLineWindows(video, startMs);
  const state = trackState(video, lines);
  const { toggle, jump } = player;
  const [followKey, setFollowKey] = useState(0);
  const preferences = usePreferences();
  const visibility = preferences.subtitle_visibility;
  const colours = preferences.word_colours;
  const markSpoken = preferences.mark_spoken_word && video.track?.is_auto_captions === true;
  useWordColourVariables(colours, preferences.spoken_word_colour);
  const { mutate: updatePreferences } = useUpdatePreferences();
  const setVisibility = useCallback(
    (change: Partial<SubtitleVisibility>) =>
      updatePreferences({ subtitle_visibility: change }),
    [updatePreferences],
  );
  const navigable = state === "ready" && player.status === "ready";
  const lineList = lines.lines;
  const lineEnd = preferences.line_end;
  const [loop, setLoop] = useState<AbLoop | null>(null);
  useLineEnd(clock, lineList, lineEnd, player, loop);
  const setLineEnd = useCallback(
    (mode: LineEnd) => updatePreferences({ line_end: mode }),
    [updatePreferences],
  );
  const cycleLineEnd = useCallback(() => {
    const i = LINE_END_MODES.findIndex((m) => m.value === lineEnd);
    const next = LINE_END_MODES[(i + 1) % LINE_END_MODES.length]!;
    setLineEnd(next.value);
    toast(`When a line ends: ${next.label}`, { id: "line-end" });
  }, [lineEnd, setLineEnd]);
  const [tab, setTab] = useState<SidebarTab>("transcript");
  const pack = useWordPack(video.id, state === "ready");
  const packWords = pack.data?.words ?? [];
  const tabs: SidebarTab[] = packWords.length > 0 ? ["transcript", "words"] : ["transcript"];
  const shownTab = tabs.includes(tab) ? tab : "transcript";
  const { words, popup, details, openDetails } = useWordPopup(
    video,
    state === "ready",
    player,
    shownTab === "words" ? "Words" : "Transcript",
  );
  const translations = useWordTranslations(video.id, state === "ready");
  const fetchUses = useFetchWordUses(video.id);
  const linkedWord = useRef(word);
  useEffect(() => {
    const lemma = linkedWord.current;
    if (!lemma || state !== "ready") return;
    linkedWord.current = null;
    fetchUses(lemma).then(
      ({ uses }) => {
        const use = uses.find((u) => u.start_ms >= startMs) ?? uses[0];
        if (use) openDetails({ index: use.line_index, i: use.i, lemma });
      },
      () => toast.error(`Couldn't open "${lemma}". Try again.`),
    );
  }, [state, fetchUses, openDetails, startMs]);
  const { onSelect } = words;
  const openWord = useCallback(
    async (lemma: string, element: HTMLElement) => {
      try {
        const first = (await fetchUses(lemma)).uses[0];
        if (first) onSelect({ index: first.line_index, i: first.i, lemma }, element);
      } catch {
        toast.error(`Couldn't open "${lemma}". Try again.`);
      }
    },
    [fetchUses, onSelect],
  );

  const lineActions = useLineActions(video.id, state === "ready", jump);
  const loopFrom = useCallback((line: Line) => setLoop((current) => nextLoop(current, line)), []);
  const reading = useReadingPause(player, {
    enabled: preferences.pause_while_reading && player.status === "ready",
    resume: preferences.resume_on_leave,
    holding: words.selected !== null,
  });

  const jumpToLine = useCallback(
    (target: keyof LineTargets) => {
      const ms = lineTargets(lineList, clock.get())[target];
      if (ms === null) return;
      jump(ms);
      setFollowKey((key) => key + 1);
    },
    [clock, jump, lineList],
  );

  useShortcuts([
    {
      code: "Space",
      ignoreWithin: "button, [role=slider], [role=menuitemradio]",
      run: toggle,
    },
    { code: "KeyR", enabled: player.status === "ready", run: cycleLineEnd },
    ...Object.entries(LINE_KEYS).map(([code, target]) => ({
      code,
      enabled: navigable,
      run: () => jumpToLine(target),
    })),
  ]);

  return (
    <Layout
      header={
        <WatchHeader
          title={video.title}
          channelName={video.channel_name}
          durationMs={video.duration_ms}
          language={video.language}
          action={
            <TranslateButton
              videoId={video.id}
              translation={video.translation}
            />
          }
        />
      }
      stage={
        <>
          <VideoStage
            hostRef={hostRef}
            status={player.status}
            onToggle={toggle}
            visibility={visibility}
            lines={lines.lines}
            clock={clock}
            language={video.language}
            translationLanguage={video.translation_language}
            words={words}
            wordTimed={markSpoken}
            colours={colours}
            subtitleStyle={preferences.subtitle_style}
            lineActions={navigable ? lineActions : undefined}
            reading={reading}
          />
          {popup}
          <ControlBar
            player={player}
            clock={clock}
            fallbackDurationMs={video.duration_ms}
            lines={navigable ? lineList : null}
            onJumpToLine={jumpToLine}
            lineEnd={lineEnd}
            onLineEnd={setLineEnd}
            loop={loop}
            onClearLoop={() => setLoop(null)}
            subtitles={{
              visibility,
              language: video.language,
              translationLanguage: video.translation_language,
              onChange: setVisibility,
            }}
          />
        </>
      }
      side={
        details ??
        (shownTab === "words" ? (
          <WordsPanel
            tabs={<SidebarTabs tabs={tabs} value={shownTab} onChange={setTab} />}
            words={packWords}
            language={video.language}
            colours={colours}
            onOpen={(lemma, element) => void openWord(lemma, element)}
          />
        ) : (
        <TranscriptPanel
          video={video}
          lines={lines.lines}
          state={state}
          clock={clock}
          followKey={followKey}
          visibility={visibility}
          statuses={words.statuses}
          translations={translations}
          colours={colours}
          markSpoken={markSpoken}
          textSize={preferences.transcript_size}
          loop={loop}
          onLoop={navigable ? loopFrom : undefined}
          onSeek={player.seek}
          tabs={<SidebarTabs tabs={tabs} value={shownTab} onChange={setTab} />}
        />
        ))
      }
    />
  );
}

export default function WatchScreen({
  videoId,
  startMs,
  word = null,
}: {
  videoId: string;
  startMs: number;
  word?: string | null;
}) {
  const video = useVideo(videoId);

  if (video.isPending) return <LoadingScreen />;
  if (video.isError) {
    const notFound =
      video.error instanceof ApiRequestError &&
      (video.error.status === 404 || video.error.status === 400);
    return notFound ? (
      <CenteredMessage
        title="This video isn't in your library"
        body="It may have been removed, or the link is wrong."
      />
    ) : (
      <CenteredMessage
        title="Couldn't load this video"
        body="Check your connection and reload the page."
      />
    );
  }
  return <Watch video={video.data} startMs={startMs} word={word} />;
}
