"use client";

import { ArrowLeft, PanelRightClose, PanelRightOpen } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import ProcessingToasts from "@/components/features/processing/ProcessingToasts";
import { Sonner } from "@/components/ui/sonner";
import { useLineEnd } from "@/hooks/useLineEnd";
import { useLineWindows } from "@/hooks/useLineWindows";
import { useReadingPause } from "@/hooks/useReadingPause";
import { useIdleControls } from "@/hooks/useIdleControls";
import { useFullscreen } from "@/hooks/useFullscreen";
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
import { activeIndex, lineTargets, type LineTargets } from "@/lib/watch/lines";
import { createPlaybackClock } from "@/lib/watch/playback-clock";
import { readTheater, writeTheater } from "@/lib/watch/theater";
import { withViewTransition } from "@/lib/view-transition";
import { cn } from "@/lib/utils";
import type {
  Line,
  LineEnd,
  SubtitleVisibility,
  VideoDetail,
} from "@linguastream/contracts";
import ControlBar from "./ControlBar";
import { LINE_END_MODES } from "./PlayerSettingsMenu";
import SidebarTabs, { type SidebarTab } from "./SidebarTabs";
import SubtitleLines from "./SubtitleLines";
import TranscriptPanel, { trackState } from "./TranscriptPanel";
import TranslateButton from "./TranslateButton";
import { useWordPopup } from "./useWordPopup";
import VideoStage from "./VideoStage";
import SearchOverlay from "@/components/features/search/overlay/SearchOverlay";
import WatchHeader from "./WatchHeader";
import SavedPanel from "./SavedPanel";
import WordsPanel from "./WordsPanel";

const LINE_KEYS: Record<string, keyof LineTargets> = {
  KeyA: "previous",
  KeyS: "repeat",
  KeyD: "next",
};

const NORMAL_WIDTH = "calc((100dvh - 11rem) * 16 / 9)";
const FULLSCREEN_WIDTH = "calc(100dvh * 16 / 9)";

const THEATER_GLOW = {
  backgroundImage: "radial-gradient(60% 55% at 50% 38%, var(--a14) 0%, transparent 70%)",
};

function Layout({
  header,
  stage,
  controls,
  side,
  theater = false,
  fullscreen = false,
  sideHidden = false,
  theaterWidth,
  controlsRef,
  controlsIdle = false,
}: {
  header: React.ReactNode;
  stage: React.ReactNode;
  controls?: React.ReactNode;
  controlsRef?: React.RefObject<HTMLDivElement | null>;
  controlsIdle?: boolean;
  side: React.ReactNode;
  theater?: boolean;
  fullscreen?: boolean;
  sideHidden?: boolean;
  theaterWidth?: string;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = rootRef.current;
    const bar = controlsRef?.current;
    if (!fullscreen || !root || !bar) return;
    const measure = () => root.style.setProperty("--controls-h", `${bar.offsetHeight}px`);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(bar);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--controls-h");
    };
  }, [fullscreen, controlsRef]);

  const width = fullscreen
    ? { maxWidth: FULLSCREEN_WIDTH }
    : { maxWidth: theater && theaterWidth ? theaterWidth : NORMAL_WIDTH };
  return (
    <div
      ref={rootRef}
      data-fullscreen={fullscreen || undefined}
      className={cn("@container h-dvh text-foreground", fullscreen ? "bg-black" : "bg-background")}
      style={theater && !fullscreen ? THEATER_GLOW : undefined}
    >
      <div className="flex h-full flex-col">
        {!fullscreen && header}
        <div
          className={
            fullscreen
              ? "flex min-h-0 flex-1 flex-row"
              : "flex min-h-0 flex-1 flex-col gap-4 px-5 pb-4 @min-[960px]:flex-row @max-[600px]:gap-0 @max-[600px]:px-0 @max-[600px]:pb-0"
          }
        >
          <section
            aria-label="Video"
            className={
              fullscreen
                ? "relative flex min-w-0 flex-1 flex-col justify-center"
                : "flex min-w-0 shrink-0 flex-col gap-3 @min-[960px]:flex-1 @max-[600px]:gap-0"
            }
          >
            <div
              className={cn(
                "mx-auto flex w-full flex-col gap-3 @max-[600px]:max-w-none! @max-[600px]:gap-0",
                theater && "@min-[960px]:min-h-0 @min-[960px]:flex-1 @min-[960px]:justify-center",
              )}
              style={width}
            >
              {stage}
            </div>
            {controls && (
              <div
                ref={controlsRef}
                data-controls=""
                data-idle={controlsIdle || undefined}
                className={cn(
                  "mx-auto w-full transition-opacity duration-200 [view-transition-name:watch-controls] motion-reduce:transition-none @max-[600px]:max-w-none!",
                  theater && "@min-[960px]:mt-auto",
                  fullscreen && "dark absolute inset-x-0 bottom-0 bg-linear-to-t from-black/85 to-transparent px-4 pt-12 pb-3",
                  controlsIdle && "opacity-0",
                )}
                style={fullscreen ? undefined : width}
              >
                {controls}
              </div>
            )}
          </section>
          <div
            id="watch-sidebar-panel"
            data-sidebar=""
            inert={sideHidden}
            className={cn(
              "flex min-h-0 flex-1 flex-col overflow-hidden [view-transition-name:watch-sidebar] @min-[960px]:w-[clamp(360px,30cqi,460px)] @min-[960px]:flex-none",
              sideHidden && "hidden",
            )}
          >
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
  const [theater, setTheater] = useState(readTheater);
  const toggleTheater = useCallback(() => {
    writeTheater(!theater);
    withViewTransition(() => setTheater(!theater));
  }, [theater]);
  const openTranscriptRef = useRef<HTMLButtonElement>(null);
  const collapseRef = useRef<HTMLButtonElement>(null);
  const focusAfterToggle = useRef<"open" | "collapse" | null>(null);
  useEffect(() => {
    const target = focusAfterToggle.current;
    focusAfterToggle.current = null;
    if (target === "open") openTranscriptRef.current?.focus();
    if (target === "collapse") collapseRef.current?.focus();
  }, [theater]);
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
  const tabs: SidebarTab[] = [
    "transcript",
    ...(packWords.length > 0 ? (["words"] as const) : []),
    ...(state === "ready" ? (["saved"] as const) : []),
  ];
  const shownTab = tabs.includes(tab) ? tab : "transcript";
  const { words, popup, details, openDetails } = useWordPopup(
    video,
    state === "ready",
    player,
    shownTab === "words" ? "Words" : shownTab === "saved" ? "Saved" : "Transcript",
    preferences.word_gestures,
  );
  const allTranslations = useWordTranslations(video.id, state === "ready");
  const translations = preferences.hover_translation ? allTranslations : undefined;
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

  const savedLineActions = useLineActions(video.id, state === "ready", jump);
  const [breakdown, setBreakdown] = useState<number | null>(null);
  const { playing, toggle: togglePlayback } = player;
  const toggleBreakdown = useCallback(
    (line?: Line) => {
      const index = line?.index ?? lineList[activeIndex(lineList, clock.get())]?.index;
      if (index === undefined) return;
      if (breakdown === index) {
        setBreakdown(null);
        return;
      }
      if (playing) togglePlayback();
      setBreakdown(index);
    },
    [breakdown, clock, lineList, playing, togglePlayback],
  );
  const wasPlaying = useRef(playing);
  useEffect(() => {
    if (playing && !wasPlaying.current) setBreakdown(null);
    wasPlaying.current = playing;
  }, [playing]);
  const lineActions = useMemo(
    () => ({ ...savedLineActions, breakdown: { index: breakdown, onToggle: toggleBreakdown } }),
    [savedLineActions, breakdown, toggleBreakdown],
  );
  const loopFrom = useCallback((line: Line) => setLoop((current) => nextLoop(current, line)), []);
  const fullscreen = useFullscreen();
  const staged = theater && !fullscreen.active;
  const idleControls = useIdleControls((preferences.hide_controls_when_idle || fullscreen.active) && player.playing);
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
    { code: "KeyT", run: toggleTheater },
    { code: "KeyF", enabled: fullscreen.supported, run: fullscreen.toggle },
    { code: "KeyG", enabled: navigable, run: () => toggleBreakdown() },
    { code: "Escape", enabled: breakdown !== null, ignoreWithin: "[role=dialog]", run: () => setBreakdown(null) },
    ...Object.entries(LINE_KEYS).map(([code, target]) => ({
      code,
      enabled: navigable,
      run: () => jumpToLine(target),
    })),
  ]);

  const styles = preferences.subtitle_style;
  const slotHeight = Math.ceil(styles.original.size * 1.5 * 2 + styles.translation.size * 1.5 + 44);
  const theaterWidth = `min(1600px, calc((100dvh - 13rem - ${slotHeight}px) * 16 / 9))`;
  const subtitles = (placement: "overlay" | "below") => (
    <SubtitleLines
      lines={lines.lines}
      clock={clock}
      language={video.language}
      translationLanguage={video.translation_language}
      visibility={visibility}
      words={words}
      tips={translations}
      wordTimed={markSpoken}
      readAlong={preferences.read_along_style}
      colours={colours}
      styles={preferences.subtitle_style}
      actions={navigable ? lineActions : undefined}
      reading={reading}
      placement={placement}
      videoId={video.id}
    />
  );
  const sidebarHeader = (
    <>
      <Button
        ref={collapseRef}
        variant="ghost"
        size="icon-sm"
        aria-label="Collapse sidebar"
        onClick={() => {
          focusAfterToggle.current = "open";
          toggleTheater();
        }}
      >
        <PanelRightClose />
      </Button>
      <SidebarTabs tabs={tabs} value={shownTab} onChange={setTab} />
    </>
  );

  return (
    <Layout
      header={
        <WatchHeader
          title={video.title}
          channelName={video.channel_name}
          durationMs={video.duration_ms}
          language={video.language}
          action={
            <>
              <TranslateButton
                videoId={video.id}
                translation={video.translation}
              />
              {theater && (
                <Button
                  ref={openTranscriptRef}
                  variant="secondary"
                  onClick={() => {
                    focusAfterToggle.current = "collapse";
                    toggleTheater();
                  }}
                >
                  <PanelRightOpen aria-hidden="true" />
                  Open transcript
                </Button>
              )}
            </>
          }
        />
      }
      stage={
        <>
          <VideoStage
            hostRef={hostRef}
            status={player.status}
            youtubeVideoId={video.youtube_video_id}
            started={player.started}
            buffering={player.buffering}
            theater={staged}
            fullscreen={fullscreen.active}
            onToggle={toggle}
          >
            {!staged && (
              <div
                data-subtitle-lift=""
                className="pointer-events-none absolute inset-0 transition-transform duration-200 motion-reduce:transition-none"
                style={
                  fullscreen.active && !idleControls.idle
                    ? { transform: "translateY(calc(-1 * var(--controls-h, 0px)))" }
                    : undefined
                }
              >
                {subtitles("overlay")}
              </div>
            )}
          </VideoStage>
          {staged && (
            <div
              data-subtitle-slot=""
              className="shrink-0 transition-transform duration-200 [view-transition-name:watch-subtitles] motion-reduce:transition-none"
              style={{ height: slotHeight, transform: idleControls.shift ? `translateY(${idleControls.shift}px)` : undefined }}
            >
              {subtitles("below")}
            </div>
          )}
          {popup}
        </>
      }
      controls={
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
          theater={theater}
          onTheater={fullscreen.active ? undefined : toggleTheater}
          fullscreen={fullscreen.supported ? { active: fullscreen.active, onToggle: fullscreen.toggle } : undefined}
          subtitles={{
            visibility,
            language: video.language,
            translationLanguage: video.translation_language,
            onChange: setVisibility,
          }}
        />
      }
      side={
        details ??
        (shownTab === "saved" ? (
          <SavedPanel
            tabs={sidebarHeader}
            videoId={video.id}
            language={video.language}
            translations={allTranslations}
            onSeek={player.seek}
          />
        ) : shownTab === "words" ? (
          <WordsPanel
            tabs={sidebarHeader}
            words={packWords}
            language={video.language}
            colours={colours}
            tips={translations}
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
          readAlong={preferences.read_along_style}
          textSize={preferences.transcript_size}
          loop={loop}
          onLoop={navigable ? loopFrom : undefined}
          onSeek={player.seek}
          tabs={sidebarHeader}
          grammar={navigable ? { videoId: video.id, index: breakdown, onToggle: () => toggleBreakdown() } : undefined}
        />
        ))
      }
      theater={staged}
      fullscreen={fullscreen.active}
      sideHidden={(theater || fullscreen.active) && !details}
      theaterWidth={theaterWidth}
      controlsRef={idleControls.barRef}
      controlsIdle={idleControls.idle}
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
