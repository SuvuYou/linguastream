import { useCallback, useRef, useState } from "react";
import {
  useSaveWord,
  useSetWordSense,
  useSetWordStatus,
  useWordSense,
  useWordLookup,
  useWordStatuses,
} from "@/hooks/useWords";
import { senseCount } from "@/lib/watch/sense";
import {
  STATUS_LABELS,
  nextStatus,
  statusOf,
  type WordTarget,
} from "@/lib/watch/words";
import { DEFAULT_PREFERENCES, type VideoDetail, type WordGestures, type WordStatus } from "@linguastream/contracts";
import type { Gesture } from "@/lib/watch/gestures";
import WordDetails from "./WordDetails";
import WordPopup from "./WordPopup";

export function useWordPopup(
  video: VideoDetail,
  ready: boolean,
  player: { playing: boolean; toggle(): void; seek(ms: number): void },
  backLabel?: string,
  gestures: WordGestures = DEFAULT_PREFERENCES.word_gestures,
) {
  const statuses = useWordStatuses(video.id, ready);
  const [target, setTarget] = useState<WordTarget | null>(null);
  const [pausedForWord, setPausedForWord] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const anchorRef = useRef<HTMLElement | null>(null);
  const lookup = useWordLookup(video.id, target);
  const { mutate: saveStatus } = useSetWordStatus(video.id);
  const saveWord = useSaveWord(video.id);
  const sense = useWordSense(video.id, target, senseCount(lookup.data) > 1);
  const setSense = useSetWordSense(video.id, target);
  const senseState = {
    pick: sense.data?.pick ?? null,
    loading: sense.isFetching,
  };
  const { playing, toggle } = player;
  const [seenPlaying, setSeenPlaying] = useState(playing);
  if (playing !== seenPlaying) {
    setSeenPlaying(playing);
    if (playing && target) {
      if (!detailsOpen) setTarget(null);
      setPausedForWord(false);
    }
  }

  const close = useCallback(
    (resume: boolean) => {
      setTarget(null);
      setDetailsOpen(false);
      setPausedForWord(false);
      if (pausedForWord && resume) toggle();
    },
    [toggle, pausedForWord],
  );

  const select = useCallback(
    (next: WordTarget, element: HTMLElement, pause = true) => {
      if (target && target.index === next.index && target.i === next.i) {
        if (!detailsOpen && pause) close(true);
        return;
      }
      anchorRef.current = element;
      if (playing && pause) {
        setPausedForWord(true);
        toggle();
      }
      setTarget(next);
    },
    [target, playing, toggle, close, detailsOpen],
  );

  const openDetails = useCallback((next: WordTarget) => {
    setTarget(next);
    setDetailsOpen(true);
  }, []);

  const setStatus = useCallback(
    (lemma: string, status: WordStatus) => {
      saveStatus({ language: video.language, lemma, status });
      setAnnouncement(`${lemma}: ${STATUS_LABELS[status]}`);
    },
    [saveStatus, video.language],
  );

  const cycle = useCallback(
    (lemma: string) =>
      setStatus(lemma, nextStatus(statusOf(statuses, lemma) ?? "unknown")),
    [setStatus, statuses],
  );

  const { mutate: saveTarget } = saveWord;
  const gesture = useCallback(
    (kind: Gesture, next: WordTarget, element: HTMLElement) => {
      const action = gestures[kind];
      if (action === "off") return false;
      if (action === "popup") select(next, element, kind !== "hover");
      else if (action === "details") openDetails(next);
      else if (action === "cycle") cycle(next.lemma);
      else if (action === "known") setStatus(next.lemma, "known");
      else saveTarget(next);
      return true;
    },
    [gestures, select, openDetails, cycle, setStatus, saveTarget],
  );

  const status = target
    ? (statusOf(statuses, target.lemma) ?? lookup.data?.status ?? null)
    : null;

  const lemma = lookup.data?.lemma ?? target?.lemma ?? "";
  const changeStatus = (next: WordStatus) => target && setStatus(target.lemma, next);
  const save = () => target && saveWord.mutate(target);
  const saving = saveWord.isPending;

  return {
    details:
      target && detailsOpen ? (
        <WordDetails
          key={`${target.index}-${target.i}`}
          lemma={lemma}
          status={status}
          lookup={lookup.data}
          isError={lookup.isError}
          onStatusChange={changeStatus}
          onSave={save}
          saving={saving}
          sense={{ pick: senseState.pick, choosing: setSense.isPending, onChoose: (choice) => setSense.mutate(choice) }}
          videoId={video.id}
          onSeek={player.seek}
          onClose={() => close(true)}
          backLabel={backLabel}
        />
      ) : null,
    openDetails,
    words: {
      statuses,
      selected: target,
      pausedForWord,
      hoverOpens: gestures.hover !== "off",
      onSelect: select,
      onGesture: gesture,
    },
    popup: (
      <>
        <WordPopup
          anchorRef={anchorRef}
          open={target !== null && !detailsOpen}
          language={video.language}
          state={
            target && {
              lemma,
              status,
              lookup: lookup.data,
              isLoading: lookup.isPending,
              isError: lookup.isError,
              sense: senseState,
            }
          }
          onStatusChange={changeStatus}
          onDetails={() => setDetailsOpen(true)}
          onSave={save}
          saving={saving}
          onClose={() => close(true)}
        />
        <span role="status" aria-live="polite" className="sr-only">
          {announcement}
        </span>
      </>
    ),
  };
}
