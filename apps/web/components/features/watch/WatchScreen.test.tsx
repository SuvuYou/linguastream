import {
  act,
  cleanup,
  configure,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  DEFAULT_PREFERENCES,
  PROCESSING_EVENT_NAME,
  getWordUsageRoute,
  mergePreferences,
  type UserPreferences,
} from "@linguastream/contracts";
import { FakeEventSource } from "@/helpers/tests/fake-event-source";
import { createWrapper } from "@/helpers/tests/providers";
import { VideoPlayerFactoryContext } from "@/hooks/useVideoPlayer";
import type {
  VideoPlayer,
  VideoPlayerEvents,
  VideoPlayerFactory,
} from "@/lib/watch/video-player";
import { mockUpdateVocabularyWord, mockVocabularyWord, resetMockVocabulary } from "@/mocks/fixtures/vocabulary";
import { MOCK_VIDEO_IDS, mockVideos } from "@/mocks/fixtures/watch";
import { mockLineGrammar } from "@/mocks/fixtures/grammar";
import {
  mockSaveWord,
  mockSavedWords,
  mockSetWordSense,
  mockWordLookup,
  mockWordSense,
  mockWordPack,
  mockWordEtymology,
  mockWordRelations,
  mockWordUses,
  mockWordUsage,
  resetMockWordStatuses,
  setMockWordStatus,
} from "@/mocks/fixtures/words";
import { useSearchOverlay } from "@/lib/search/overlay-store";
import WatchScreen from "./WatchScreen";

const api = {
  preferences: DEFAULT_PREFERENCES as UserPreferences,
  failPreferences: false,
  translating: new Set<string>(),
  words: false,
  failStatus: false,
  statusChanges: [] as unknown[],
  senseChoices: [] as unknown[],
  wordEdits: [] as unknown[],
  extrasCalls: [] as string[],
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

function wordsApi(url: URL, init?: RequestInit): Response | null {
  if (!api.words) return null;
  if (url.pathname === "/api/vocabulary/status" && init?.method === "PUT") {
    if (api.failStatus) return json({ error: "boom" }, 500);
    const change = JSON.parse(String(init.body));
    api.statusChanges.push(change);
    setMockWordStatus(change.lemma, change.status);
    return json(change);
  }
  const save = /^\/api\/videos\/([^/]+)\/lines\/(\d+)\/words\/(\d+)\/save$/.exec(url.pathname);
  if (save && init?.method === "POST") {
    const line = mockVideos[save[1]!]!.lines.find((l) => l.index === Number(save[2]))!;
    return json(mockSaveWord(save[1]!, line, Number(save[3])));
  }
  const sense = /^\/api\/videos\/([^/]+)\/lines\/(\d+)\/words\/(\d+)\/sense$/.exec(url.pathname);
  if (sense) {
    const line = mockVideos[sense[1]!]!.lines.find((l) => l.index === Number(sense[2]))!;
    if (init?.method === "PUT") {
      api.senseChoices.push(JSON.parse(String(init.body)));
      return json(mockSetWordSense(line, Number(sense[3]), JSON.parse(String(init.body))));
    }
    return json(mockWordSense(line, Number(sense[3])));
  }
  const vocabularyWord = /^\/api\/vocabulary\/words\/([^/]+)$/.exec(url.pathname);
  if (vocabularyWord) {
    if (init?.method === "PATCH") {
      const body = JSON.parse(String(init.body));
      api.wordEdits.push(body);
      return json(mockUpdateVocabularyWord(vocabularyWord[1]!, body));
    }
    return json(mockVocabularyWord(vocabularyWord[1]!));
  }
  const extras = /^\/api\/dictionary\/([^/]+)\/([^/]+)\/(related|etymology)$/.exec(url.pathname);
  if (extras) {
    api.extrasCalls.push(extras[3]!);
    const lemma = decodeURIComponent(extras[2]!);
    return json(extras[3] === "related" ? mockWordRelations(lemma) : mockWordEtymology(lemma));
  }
  if (/^\/api\/dictionary\/[^/]+\/[^/]+\/usage$/.test(url.pathname))
    return json(mockWordUsage(getWordUsageRoute.query!.parse(Object.fromEntries(url.searchParams))));
  const uses = /^\/api\/videos\/([^/]+)\/words\/([^/]+)\/uses$/.exec(url.pathname);
  if (uses) return json(mockWordUses(mockVideos[uses[1]!]!.lines, decodeURIComponent(uses[2]!)));
  const savedWords = /^\/api\/videos\/([^/]+)\/saved-words$/.exec(url.pathname);
  if (savedWords) {
    const entry = mockVideos[savedWords[1]!]!;
    return json(mockSavedWords(entry.video.id, entry.lines));
  }
  const pack = /^\/api\/videos\/([^/]+)\/words$/.exec(url.pathname);
  if (pack) {
    const entry = mockVideos[pack[1]!]!;
    return json(mockWordPack(entry.video.id, entry.lines));
  }
  const lookup = /^\/api\/videos\/([^/]+)\/lines\/(\d+)\/words\/(\d+)$/.exec(url.pathname);
  if (lookup) {
    const line = mockVideos[lookup[1]!]!.lines.find((l) => l.index === Number(lookup[2]))!;
    return json(mockWordLookup(lookup[1]!, line, Number(lookup[3])));
  }
  return null;
}

function stubApi() {
  const fetchMock = vi.fn(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input), "http://localhost");
      const words = wordsApi(url, init);
      if (words) return words;
      const grammar = /^\/api\/videos\/([^/]+)\/lines\/(\d+)\/grammar$/.exec(url.pathname);
      if (grammar) return json(mockLineGrammar(Number(grammar[2])));
      if (url.pathname === "/api/preferences") {
        if (init?.method === "PATCH") {
          if (api.failPreferences)
            return new Response(JSON.stringify({ error: "boom" }), {
              status: 500,
            });
          api.preferences = mergePreferences(api.preferences, JSON.parse(String(init.body)));
        }
        return new Response(JSON.stringify(api.preferences), { status: 200 });
      }
      const translate = /^\/api\/videos\/([^/]+)\/translation$/.exec(url.pathname);
      if (translate && init?.method === "POST") {
        api.translating.add(translate[1]!);
        return new Response(
          JSON.stringify({ video_id: translate[1], translation: { language: "en", status: "pending" } }),
          { status: 202 },
        );
      }
      const match = /^\/api\/videos\/([^/]+)(\/lines)?$/.exec(url.pathname);
      const entry = match ? mockVideos[match[1]!] : undefined;
      if (!entry)
        return new Response(JSON.stringify({ error: "Not found" }), {
          status: 404,
        });
      if (!match![2]) {
        const video = api.translating.has(match![1]!)
          ? {
              ...entry.video,
              translation: { language: "en", status: "pending", error_code: null, progress: null },
            }
          : entry.video;
        return new Response(JSON.stringify(video), { status: 200 });
      }
      const from = Number(url.searchParams.get("from_ms"));
      const to = Number(url.searchParams.get("to_ms"));
      const lines = entry.lines.filter(
        (l) => l.start_ms >= from && l.start_ms < to,
      );
      return new Response(JSON.stringify({ from_ms: from, to_ms: to, lines }), {
        status: 200,
      });
    },
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function fakePlayer() {
  let events: VideoPlayerEvents | undefined;
  const state = { seconds: 0 };
  const player: VideoPlayer = {
    play: vi.fn(() => events?.onPlayingChange(true)),
    pause: vi.fn(() => events?.onPlayingChange(false)),
    seekTo: vi.fn((s: number) => {
      state.seconds = s;
    }),
    getCurrentTime: () => state.seconds,
    getDuration: () => 768,
    setPlaybackRate: vi.fn(),
    setVolume: vi.fn(),
    mute: vi.fn(),
    unMute: vi.fn(),
    destroy: vi.fn(),
  };
  const factory: VideoPlayerFactory = vi.fn(async (_host, _options, ev) => {
    events = ev;
    setTimeout(() => ev.onReady(), 0);
    return player;
  });
  return { player, factory, state, events: () => events! };
}

function renderWatch(videoId: string, fake = fakePlayer(), startMs = 0, word: string | null = null) {
  const Wrapper = createWrapper();
  render(
    <VideoPlayerFactoryContext.Provider value={fake.factory}>
      <TooltipProvider>
        <Wrapper>
          <WatchScreen videoId={videoId} startMs={startMs} word={word} />
        </Wrapper>
      </TooltipProvider>
    </VideoPlayerFactoryContext.Provider>,
  );
  return fake;
}

const transcript = async () =>
  within(await screen.findByRole("complementary", { name: "Transcript" }));
const lineText = (text: string) => (_: string, element: Element | null) =>
  !!element?.hasAttribute("lang") && element.textContent === text;
const firstLine = async (text: string) =>
  (await (await transcript()).findAllByText(lineText(text)))[0]!;

beforeEach(() => {
  api.preferences = DEFAULT_PREFERENCES;
  api.failPreferences = false;
  api.translating.clear();
  api.words = false;
  api.failStatus = false;
  api.statusChanges = [];
  api.senseChoices = [];
  api.wordEdits = [];
  api.extrasCalls = [];
  resetMockWordStatuses();
  resetMockVocabulary();
  Element.prototype.scrollIntoView = vi.fn();
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  stubApi();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

configure({ asyncUtilTimeout: 4000 });
vi.setConfig({ testTimeout: 15_000 });

describe("WatchScreen", () => {
  it("shows the video's header and its transcript with translations", async () => {
    renderWatch(MOCK_VIDEO_IDS.normal);

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /Ein Tag in Hamburg/,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("12:48")).toBeInTheDocument();
    expect(await firstLine("Guten Morgen aus Hamburg!")).toHaveAttribute(
      "lang",
      "de",
    );
    expect(await firstLine("Good morning from Hamburg!")).toHaveAttribute(
      "lang",
      "en",
    );
  });

  it("marks the line at the playhead and seeks when a line is clicked", async () => {
    const fake = renderWatch(MOCK_VIDEO_IDS.normal);
    const line = mockVideos[MOCK_VIDEO_IDS.normal]!.lines[5]!;

    const button = (await firstLine(line.text)).closest("button")!;
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Play (Space)" }),
      ).toBeEnabled(),
    );
    await userEvent.setup().click(button);

    expect(fake.player.seekTo).toHaveBeenCalledWith(line.start_ms / 1000);
    expect(button).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("region", { name: "Video" })).toHaveTextContent(
      line.text,
    );
  });

  it("sets an A–B loop from the hover button on any line and clears it", async () => {
    renderWatch(MOCK_VIDEO_IDS.normal);
    const lines = mockVideos[MOCK_VIDEO_IDS.normal]!.lines;
    await waitFor(() => expect(screen.getByRole("button", { name: "Play (Space)" })).toBeEnabled());
    const user = userEvent.setup();
    const panel = await transcript();
    const row = async (index: number) => within((await firstLine(lines[index]!.text)).closest(".group\\/row") as HTMLElement);

    expect(panel.queryByRole("toolbar", { name: "Line actions" })).toBeNull();
    expect(panel.queryByRole("button", { name: "Play this line" })).toBeNull();
    await user.click((await row(3)).getByRole("button", { name: "Loop from here" }));
    expect(screen.getByText(/Loop from .* · pick the end line/)).toBeInTheDocument();
    expect((await row(3)).getByText("Loop start")).toBeInTheDocument();

    await user.click((await row(5)).getByRole("button", { name: "Loop to here" }));
    expect(screen.getByText(/^Loop A–B /)).toBeInTheDocument();
    expect((await row(5)).getByText("Loop end")).toBeInTheDocument();
    expect(document.querySelectorAll("[data-in-loop]")).toHaveLength(3);
    const [first, middle, last] = [...document.querySelectorAll("[data-in-loop]")];
    expect(first).toHaveClass("rounded-b-none");
    expect(middle).toHaveClass("rounded-none");
    expect(last).toHaveClass("rounded-t-none");
    expect(document.querySelector("[data-loop-band]")).toBeInTheDocument();
    expect((await row(7)).getByRole("button", { name: "Start a new loop here" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Clear loop" }));
    expect(screen.queryByText(/^Loop A–B /)).toBeNull();
    expect(document.querySelector("[data-loop-band]")).toBeNull();
    expect(panel.queryByText("Loop start")).toBeNull();
  });

  it("collapses the sidebar into theater mode with the subtitles below the video", async () => {
    renderWatch(MOCK_VIDEO_IDS.normal);
    const lines = mockVideos[MOCK_VIDEO_IDS.normal]!.lines;
    await waitFor(() => expect(screen.getByRole("button", { name: "Play (Space)" })).toBeEnabled());
    const user = userEvent.setup();
    await user.click((await firstLine(lines[0]!.text)).closest("button")!);
    expect(document.querySelector('[data-placement="overlay"]')).toBeInTheDocument();
    const normalControls = document.querySelector("[data-controls]") as HTMLElement;
    expect(normalControls).not.toHaveClass("@min-[960px]:mt-auto");
    expect(normalControls).toHaveClass("mx-auto");
    expect(normalControls.style.maxWidth).toContain("11rem");

    await user.click(screen.getByRole("button", { name: "Collapse sidebar" }));
    expect(document.querySelector("[data-sidebar]")).toHaveAttribute("inert");
    expect(document.querySelector("[data-sidebar]")).not.toHaveAttribute("aria-hidden");
    expect(screen.getByRole("button", { name: "Open transcript" })).toHaveFocus();
    expect(screen.getByRole("button", { name: "Theater mode (T)" })).toHaveAttribute("aria-pressed", "true");
    const below = document.querySelector('[data-placement="below"]') as HTMLElement;
    expect(below).toBeInTheDocument();
    expect(document.querySelector('[data-placement="overlay"]')).toBeNull();
    expect(below.querySelector('p[lang="de"]')).toHaveTextContent(lines[0]!.text);
    expect(within(below).getByRole("toolbar", { name: "Line actions" })).toBeInTheDocument();
    const slot = document.querySelector("[data-subtitle-slot]") as HTMLElement;
    expect(slot.style.height).toBe("157px");
    const controls = document.querySelector("[data-controls]") as HTMLElement;
    expect(controls).toHaveClass("@min-[960px]:mt-auto", "mx-auto");
    expect(controls.style.maxWidth).toContain("1600px");
    expect(window.localStorage.getItem("theater-mode")).toBe("on");
    window.localStorage.clear();
  });

  describe("hide controls when idle", () => {
    afterEach(() => {
      vi.useRealTimers();
      window.localStorage.clear();
    });

    async function playIdle(preferences: Partial<UserPreferences>) {
      api.preferences = { ...DEFAULT_PREFERENCES, ...preferences };
      vi.stubGlobal("matchMedia", (query: string) => ({ matches: query === "(hover: hover)" }));
      window.localStorage.setItem("theater-mode", "on");
      const fake = renderWatch(MOCK_VIDEO_IDS.normal);
      await waitFor(() => expect(screen.getByRole("button", { name: "Play (Space)" })).toBeEnabled());
      const controls = document.querySelector("[data-controls]") as HTMLElement;
      Object.defineProperty(controls, "offsetHeight", { configurable: true, value: 64 });
      vi.useFakeTimers({ shouldAdvanceTime: true });
      act(() => fake.events().onPlayingChange(true));
      act(() => vi.advanceTimersByTime(3000));
      return controls;
    }

    it("fades the bar while playing and moves the theater subtitles into its space", async () => {
      const controls = await playIdle({ hide_controls_when_idle: true });
      await waitFor(() => expect(controls).toHaveAttribute("data-idle"));
      expect(controls).toHaveClass("opacity-0");
      const slot = document.querySelector("[data-subtitle-slot]") as HTMLElement;
      expect(slot.style.transform).toBe("translateY(64px)");

      fireEvent.pointerMove(window);
      expect(controls).not.toHaveAttribute("data-idle");
      expect(slot.style.transform).toBe("");
    });

    it("keeps the bar while the setting is off", async () => {
      const controls = await playIdle({ hide_controls_when_idle: false });
      expect(controls).not.toHaveAttribute("data-idle");
      expect(controls).not.toHaveClass("opacity-0");
    });
  });

  it("opens in remembered theater mode and leaves it with Open transcript, T or the button", async () => {
    window.localStorage.setItem("theater-mode", "on");
    renderWatch(MOCK_VIDEO_IDS.normal);
    const user = userEvent.setup();
    await waitFor(() => expect(screen.getByRole("button", { name: "Open transcript" })).toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: "Open transcript" }));
    expect(await screen.findByRole("complementary", { name: "Transcript" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Collapse sidebar" })).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Open transcript" })).toBeNull();

    await user.keyboard("t");
    expect(screen.getByRole("button", { name: "Theater mode (T)" })).toHaveAttribute("aria-pressed", "true");
    await user.click(screen.getByRole("button", { name: "Theater mode (T)" }));
    expect(screen.getByRole("button", { name: "Theater mode (T)" })).toHaveAttribute("aria-pressed", "false");
    expect(window.localStorage.getItem("theater-mode")).toBe("off");
    window.localStorage.clear();
  });

  it("follows playback and offers to come back after the user scrolls", async () => {
    const fake = renderWatch(MOCK_VIDEO_IDS.normal);
    const lines = mockVideos[MOCK_VIDEO_IDS.normal]!.lines;
    const first = await firstLine(lines[0]!.text);
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Play (Space)" }),
      ).toBeEnabled(),
    );

    await userEvent.setup().click(await firstLine(lines[3]!.text));
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();

    fireEvent.wheel(first.closest("[class*=overflow-y-auto]")!);
    const panel = await transcript();
    const back = await panel.findByRole("button", {
      name: "Back to current line",
    });
    vi.mocked(Element.prototype.scrollIntoView).mockClear();
    await userEvent.setup().click(back);
    expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
    expect(
      panel.queryByRole("button", { name: "Back to current line" }),
    ).toBeNull();
    expect(fake.player.seekTo).toHaveBeenCalledTimes(1);
  });

  it("plays and pauses with the button and with Space", async () => {
    const fake = renderWatch(MOCK_VIDEO_IDS.normal);
    const play = await screen.findByRole("button", { name: "Play (Space)" });
    await waitFor(() => expect(play).toBeEnabled());

    await userEvent.setup().click(play);
    expect(fake.player.play).toHaveBeenCalled();
    expect(
      await screen.findByRole("button", { name: "Pause (Space)" }),
    ).toBeInTheDocument();

    act(() => {
      (document.activeElement as HTMLElement | null)?.blur();
    });
    fireEvent.keyDown(document.body, { code: "Space", key: " " });
    expect(fake.player.pause).toHaveBeenCalled();
  });

  it("plays and pauses when the video is clicked", async () => {
    const fake = renderWatch(MOCK_VIDEO_IDS.normal);
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Play (Space)" }),
      ).toBeEnabled(),
    );
    const host = screen
      .getByRole("region", { name: "Video" })
      .querySelector("[class*=pointer-events-none]")!;
    await userEvent.setup().click(host);
    expect(fake.player.play).toHaveBeenCalled();
  });

  it("seeks with the keyboard on the seek bar", async () => {
    const fake = renderWatch(MOCK_VIDEO_IDS.normal);
    const seek = await screen.findByRole("slider", { name: "Seek" });
    await waitFor(() => expect(seek).not.toHaveAttribute("aria-disabled"));
    fireEvent.keyDown(seek, { key: "ArrowRight" });
    expect(fake.player.seekTo).toHaveBeenCalledWith(5);
    fireEvent.keyDown(seek, { key: "End" });
    expect(fake.player.seekTo).toHaveBeenLastCalledWith(768);
  });

  it("starts at ?t= and loads the window around it first", async () => {
    const fetchMock = stubApi();
    const fake = fakePlayer();
    renderWatch(MOCK_VIDEO_IDS.normal, fake, 7 * 60_000);

    await firstLine("Guten Morgen aus Hamburg!");
    expect(fake.factory).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ startSeconds: 420 }),
      expect.anything(),
    );
    const lineCalls = fetchMock.mock.calls
      .map(([u]) => String(u))
      .filter((u) => u.includes("/lines"));
    expect(lineCalls[0]).toContain("from_ms=300000");
  });

  it("filters lines", async () => {
    renderWatch(MOCK_VIDEO_IDS.normal);
    await firstLine("Guten Morgen aus Hamburg!");
    const panel = await transcript();

    const user = userEvent.setup();
    await user.click(panel.getByRole("button", { name: "Filter lines" }));
    await user.type(
      panel.getByRole("searchbox", { name: "Filter lines" }),
      "Fischmarkt",
    );

    expect(panel.getAllByText(/Fischmarkt/).length).toBeGreaterThan(0);
    expect(panel.queryByText(lineText("Guten Morgen aus Hamburg!"))).toBeNull();
    const marks = panel.getAllByText(
      (_, element) => element?.tagName === "MARK" && element.textContent === "Fischmarkt",
    );
    expect(marks.length).toBeGreaterThan(0);
    expect(marks[0]!.closest("[lang]")).toHaveAttribute("lang", "de");

    await user.type(
      panel.getByRole("searchbox", { name: "Filter lines" }),
      "xyzzy",
    );
    expect(panel.getByText(/No lines match/)).toBeInTheDocument();

    await user.click(panel.getByRole("button", { name: "Close filter" }));
    expect(panel.getByRole("button", { name: "Filter lines" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(
      (await panel.findAllByText(lineText("Guten Morgen aus Hamburg!"))).length,
    ).toBeGreaterThan(0);
  });

  it("says the transcript is being prepared while the video still loads", async () => {
    const fake = renderWatch(MOCK_VIDEO_IDS.preparing);
    expect(
      await (await transcript()).findByText("Preparing the transcript"),
    ).toBeInTheDocument();
    await waitFor(() => expect(fake.factory).toHaveBeenCalled());
  });

  it("says when preparing failed", async () => {
    renderWatch(MOCK_VIDEO_IDS.failed);
    expect(
      await (await transcript()).findByText("Couldn't prepare this transcript"),
    ).toBeInTheDocument();
  });

  it("shows only the German line without a translation", async () => {
    renderWatch(MOCK_VIDEO_IDS.noTranslation);
    await firstLine("Guten Morgen aus Hamburg!");
    expect(
      (await transcript()).queryByText("Good morning from Hamburg!"),
    ).toBeNull();
  });

  it("offers to translate a video without a translation and shows it's on the way", async () => {
    const fetchMock = stubApi();
    renderWatch(MOCK_VIDEO_IDS.noTranslation);
    await userEvent.click(await screen.findByRole("button", { name: "Translate into English" }));

    expect(fetchMock).toHaveBeenCalledWith(
      `/api/videos/${MOCK_VIDEO_IDS.noTranslation}/translation`,
      expect.objectContaining({ method: "POST" }),
    );
    expect(await screen.findByText("Translating…")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Translate into/ })).toBeNull();

    act(() =>
      FakeEventSource.latest().emit(PROCESSING_EVENT_NAME, {
        type: "step",
        track_id: "0190f3c2-7d1a-7c00-8b00-000000000009",
        video_id: MOCK_VIDEO_IDS.noTranslation,
        title: "x",
        step: "translate",
        step_index: 3,
        step_count: 5,
        progress: { done: 120, total: 812 },
      }),
    );
    expect(await screen.findByText("Translating 15%")).toBeInTheDocument();
    expect(screen.getAllByText("120 of 812 lines").length).toBeGreaterThan(0);
  });

  it("says why a translation failed and offers to try again", async () => {
    const entry = mockVideos[MOCK_VIDEO_IDS.noTranslation]!;
    const original = entry.video.translation;
    entry.video.translation = { language: "en", status: "failed", error_code: "provider_unavailable", progress: { done: 3, total: 9 } };
    try {
      renderWatch(MOCK_VIDEO_IDS.noTranslation);
      expect(await screen.findByText(/Translation failed\. The translation service \(Gemini\) didn't answer/)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Translate again" })).toBeInTheDocument();

      entry.video.translation = { language: "en", status: "failed", error_code: "spend_cap", progress: null };
      cleanup();
      renderWatch(MOCK_VIDEO_IDS.noTranslation);
      expect(await screen.findByText(/AI budget is used up/)).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Translate again" })).toBeNull();
    } finally {
      entry.video.translation = original;
    }
  });

  it("offers no translate button for a translated or unfinished video", async () => {
    renderWatch(MOCK_VIDEO_IDS.normal);
    await firstLine("Guten Morgen aus Hamburg!");
    expect(screen.queryByRole("button", { name: /Translat/ })).toBeNull();
  });

  it("reloads the video and its lines when its processing finishes", async () => {
    const fetchMock = stubApi();
    renderWatch(MOCK_VIDEO_IDS.noTranslation);
    await firstLine("Guten Morgen aus Hamburg!");
    const videoCalls = () =>
      fetchMock.mock.calls.filter(([url]) => String(url) === `/api/videos/${MOCK_VIDEO_IDS.noTranslation}`).length;
    const before = videoCalls();
    const ids = { track_id: "0190f3c2-7d1a-7c00-8b00-000000000009", title: "x" };

    act(() =>
      FakeEventSource.latest().emit(PROCESSING_EVENT_NAME, { type: "ready", video_id: "0190f3c2-7d1a-7c00-8b00-00000000ffff", ...ids }),
    );
    act(() =>
      FakeEventSource.latest().emit(PROCESSING_EVENT_NAME, { type: "step", video_id: MOCK_VIDEO_IDS.noTranslation, step: "translate", step_index: 3, step_count: 5, ...ids }),
    );
    expect(videoCalls()).toBe(before);

    act(() =>
      FakeEventSource.latest().emit(PROCESSING_EVENT_NAME, { type: "ready", video_id: MOCK_VIDEO_IDS.noTranslation, ...ids }),
    );
    await waitFor(() => expect(videoCalls()).toBe(before + 1));
  });

  it("says so when the video isn't in the library", async () => {
    renderWatch("0190f3c2-7d1a-7c00-8a00-00000000dead");
    expect(
      await screen.findByRole("heading", {
        name: "This video isn't in your library",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Back to library/ }),
    ).toHaveAttribute("href", "/dashboard/personal");
  });

  it("keeps the transcript when the video can't play", async () => {
    const fake = fakePlayer();
    fake.factory = vi.fn(async (_h, _o, ev) => {
      setTimeout(() => ev.onError(150), 0);
      return fake.player;
    });
    renderWatch(MOCK_VIDEO_IDS.normal, fake);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "can't play here",
    );
    await firstLine("Guten Morgen aus Hamburg!");
  });

  describe("line navigation", () => {
    const lines = mockVideos[MOCK_VIDEO_IDS.normal]!.lines;

    async function ready(startMs = 0) {
      const fake = renderWatch(MOCK_VIDEO_IDS.normal, fakePlayer(), startMs);
      await firstLine(lines[0]!.text);
      await waitFor(() =>
        expect(
          screen.getByRole("button", { name: "Next line (D)" }),
        ).toBeEnabled(),
      );
      return fake;
    }

    it("jumps with the buttons and starts playback", async () => {
      const fake = await ready(lines[3]!.start_ms + 200);
      const user = userEvent.setup();

      await user.click(screen.getByRole("button", { name: "Next line (D)" }));
      expect(fake.player.seekTo).toHaveBeenLastCalledWith(
        lines[4]!.start_ms / 1000,
      );
      expect(fake.player.play).toHaveBeenCalledTimes(1);

      await user.click(screen.getByRole("button", { name: "Repeat line (S)" }));
      expect(fake.player.seekTo).toHaveBeenLastCalledWith(
        lines[4]!.start_ms / 1000,
      );

      await user.click(
        screen.getByRole("button", { name: "Previous line (A)" }),
      );
      expect(fake.player.seekTo).toHaveBeenLastCalledWith(
        lines[3]!.start_ms / 1000,
      );
      expect(fake.player.play).toHaveBeenCalledTimes(1);
    });

    it("jumps with A, S and D but not while typing or with a modifier", async () => {
      const fake = await ready(lines[3]!.start_ms + 200);

      fireEvent.keyDown(document.body, { code: "KeyD", key: "d" });
      expect(fake.player.seekTo).toHaveBeenLastCalledWith(
        lines[4]!.start_ms / 1000,
      );
      fireEvent.keyDown(document.body, { code: "KeyA", key: "a" });
      expect(fake.player.seekTo).toHaveBeenLastCalledWith(
        lines[3]!.start_ms / 1000,
      );
      fireEvent.keyDown(document.body, { code: "KeyS", key: "s" });
      expect(fake.player.seekTo).toHaveBeenLastCalledWith(
        lines[3]!.start_ms / 1000,
      );
      const calls = vi.mocked(fake.player.seekTo).mock.calls.length;

      fireEvent.keyDown(document.body, {
        code: "KeyS",
        key: "s",
        ctrlKey: true,
      });
      fireEvent.keyDown(document.body, {
        code: "KeyD",
        key: "d",
        repeat: true,
      });
      const panel = await transcript();
      await userEvent
        .setup()
        .click(panel.getByRole("button", { name: "Filter lines" }));
      fireEvent.keyDown(
        panel.getByRole("searchbox", { name: "Filter lines" }),
        { code: "KeyD", key: "d" },
      );
      expect(fake.player.seekTo).toHaveBeenCalledTimes(calls);
    });

    it("still jumps with the volume slider focused", async () => {
      const fake = await ready(lines[3]!.start_ms + 200);
      const volume = screen.getByRole("slider", { name: "Volume" });
      volume.focus();
      fireEvent.keyDown(volume, { code: "KeyD", key: "d" });
      expect(fake.player.seekTo).toHaveBeenLastCalledWith(
        lines[4]!.start_ms / 1000,
      );
    });

    it("disables previous and repeat before the first line", async () => {
      await ready(0);
      expect(
        screen.getByRole("button", { name: "Previous line (A)" }),
      ).toBeDisabled();
      expect(
        screen.getByRole("button", { name: "Repeat line (S)" }),
      ).toBeDisabled();
    });

    it("disables next on the last line", async () => {
      renderWatch(
        MOCK_VIDEO_IDS.normal,
        fakePlayer(),
        lines.at(-1)!.start_ms + 100,
      );
      await waitFor(() =>
        expect(
          screen.getByRole("button", { name: "Repeat line (S)" }),
        ).toBeEnabled(),
      );
      expect(
        screen.getByRole("button", { name: "Next line (D)" }),
      ).toBeDisabled();
    });

    it("stays disabled while the transcript is being prepared", async () => {
      const fake = renderWatch(MOCK_VIDEO_IDS.preparing);
      await waitFor(() =>
        expect(
          screen.getByRole("button", { name: "Play (Space)" }),
        ).toBeEnabled(),
      );
      expect(
        screen.getByRole("button", { name: "Next line (D)" }),
      ).toBeDisabled();
      fireEvent.keyDown(document.body, { code: "KeyD", key: "d" });
      expect(fake.player.seekTo).not.toHaveBeenCalled();
    });

    it("brings the transcript back to the current line after a manual scroll", async () => {
      await ready(lines[3]!.start_ms + 200);
      const panel = await transcript();
      fireEvent.wheel(
        (await firstLine(lines[0]!.text)).closest("[class*=overflow-y-auto]")!,
      );
      expect(
        await panel.findByRole("button", { name: "Back to current line" }),
      ).toBeInTheDocument();

      fireEvent.keyDown(document.body, { code: "KeyD", key: "d" });
      await waitFor(() =>
        expect(
          panel.queryByRole("button", { name: "Back to current line" }),
        ).toBeNull(),
      );
    });
  });

  describe("subtitle visibility", () => {
    const first = mockVideos[MOCK_VIDEO_IDS.normal]!.lines[0]!;
    const video = () => screen.getByRole("region", { name: "Video" });

    async function openMenu() {
      renderWatch(MOCK_VIDEO_IDS.normal, fakePlayer(), first.start_ms + 100);
      await firstLine(first.text);
      const trigger = screen.getByRole("button", {
        name: "Subtitles: show, blur or hide each track",
      });
      await waitFor(() => expect(trigger).toBeEnabled());
      const user = userEvent.setup();
      await user.click(trigger);
      return {
        user,
        menu: within(
          await screen.findByRole("dialog", { name: "Subtitle visibility" }),
        ),
      };
    }

    it("hides a track on the video and in the transcript and saves it", async () => {
      const { user, menu } = await openMenu();
      expect(
        menu.getByRole("radiogroup", { name: "German" }),
      ).toBeInTheDocument();
      expect(
        menu.getByRole("radiogroup", { name: "English" }),
      ).toBeInTheDocument();

      await user.click(
        within(menu.getByRole("radiogroup", { name: "German" })).getByRole(
          "radio",
          { name: "Hide" },
        ),
      );

      expect(within(video()).queryByText(lineText(first.text))).toBeNull();
      expect(within(video()).getByText(first.translation!)).toBeInTheDocument();
      expect((await transcript()).queryByText(lineText(first.text))).toBeNull();
      await waitFor(() =>
        expect(api.preferences.subtitle_visibility).toEqual({
          original: "hide",
          translation: "show",
        }),
      );
    });

    it("blurs a track until hover", async () => {
      const { user, menu } = await openMenu();
      await user.click(
        within(menu.getByRole("radiogroup", { name: "English" })).getByRole(
          "radio",
          { name: "Blur" },
        ),
      );

      const onVideo = within(video()).getByText(first.translation!);
      expect(onVideo).toHaveAttribute("data-blurred");
      expect(onVideo.className).toContain("blur-[6px]");
      expect(onVideo.parentElement).toHaveAttribute("tabindex", "0");
      expect((await firstLine(first.translation!)).className).toContain(
        "blur-[5px]",
      );
    });

    it("shows a placeholder in the transcript when both tracks are hidden", async () => {
      api.preferences = {
        ...DEFAULT_PREFERENCES,
        subtitle_visibility: { original: "hide", translation: "hide" },
      };
      renderWatch(MOCK_VIDEO_IDS.normal, fakePlayer(), first.start_ms + 100);
      const panel = await transcript();
      expect((await panel.findAllByText("Hidden")).length).toBeGreaterThan(0);
      expect(within(video()).queryByText(lineText(first.text))).toBeNull();
      expect(within(video()).queryByText(first.translation!)).toBeNull();
    });

    it("rolls back when saving fails", async () => {
      api.failPreferences = true;
      const { user, menu } = await openMenu();
      await user.click(
        within(menu.getByRole("radiogroup", { name: "German" })).getByRole(
          "radio",
          { name: "Hide" },
        ),
      );

      await waitFor(() =>
        expect(
          within(menu.getByRole("radiogroup", { name: "German" })).getByRole(
            "radio",
            { name: "Show" },
          ),
        ).toBeChecked(),
      );
      expect(
        await screen.findByText("Couldn't save the subtitle setting"),
      ).toBeInTheDocument();
      expect(
        within(video()).getByText(
          (_, element) =>
            element?.tagName === "P" && element.textContent === first.text,
        ),
      ).toBeInTheDocument();
    });

    it("offers only the original track without a translation", async () => {
      renderWatch(MOCK_VIDEO_IDS.noTranslation);
      const trigger = await screen.findByRole("button", {
        name: "Subtitles: show, blur or hide each track",
      });
      await waitFor(() => expect(trigger).toBeEnabled());
      await userEvent.setup().click(trigger);
      const menu = within(
        await screen.findByRole("dialog", { name: "Subtitle visibility" }),
      );
      expect(
        menu.getByRole("radiogroup", { name: "German" }),
      ).toBeInTheDocument();
      expect(menu.queryByRole("radiogroup", { name: "English" })).toBeNull();
    });
  });

  describe("words", () => {
    const line = mockVideos[MOCK_VIDEO_IDS.normal]!.lines[2]!;
    const video = () => within(screen.getByRole("region", { name: "Video" }));
    const word = async (text: string) =>
      (await screen.findAllByRole("button", { name: text })).find((el) =>
        el.hasAttribute("data-word"),
      )!;

    beforeEach(() => {
      api.words = true;
    });

    async function renderLine() {
      const fake = fakePlayer();
      fake.state.seconds = (line.start_ms + 100) / 1000;
      renderWatch(MOCK_VIDEO_IDS.normal, fake, line.start_ms + 100);
      await waitFor(() =>
        expect(screen.getByRole("button", { name: "Play (Space)" })).toBeEnabled(),
      );
      await waitFor(async () => expect((await word("Hafen")).className).toContain("bg-unknown"));
      return fake;
    }

    describe("fullscreen", () => {
      let fullscreenElement: Element | null = null;

      beforeEach(() => {
        fullscreenElement = null;
        Object.defineProperty(document, "fullscreenEnabled", { configurable: true, get: () => true });
        Object.defineProperty(document, "fullscreenElement", { configurable: true, get: () => fullscreenElement });
        document.documentElement.requestFullscreen = vi.fn(async () => {
          fullscreenElement = document.documentElement;
          document.dispatchEvent(new Event("fullscreenchange"));
        });
        document.exitFullscreen = vi.fn(async () => {
          fullscreenElement = null;
          document.dispatchEvent(new Event("fullscreenchange"));
        });
      });

      afterEach(() => {
        Reflect.deleteProperty(document, "fullscreenEnabled");
        Reflect.deleteProperty(document, "fullscreenElement");
      });

      it("puts the page in fullscreen with the video filling it, keeps the word popup, and leaves with F", async () => {
        await renderLine();
        const user = userEvent.setup();
        await user.click(screen.getByRole("button", { name: "Fullscreen (F)" }));

        expect(document.documentElement.requestFullscreen).toHaveBeenCalled();
        await waitFor(() => expect(document.querySelector("[data-fullscreen]")).toBeInTheDocument());
        expect(screen.getByRole("button", { name: "Exit fullscreen (F)" })).toHaveAttribute("aria-pressed", "true");
        expect(screen.queryByRole("link", { name: /Back to library/ })).toBeNull();
        expect(screen.queryByRole("button", { name: "Theater mode (T)" })).toBeNull();
        expect(document.querySelector("[data-sidebar]")).toHaveAttribute("inert");
        expect(document.querySelector("[data-controls]")).toHaveClass("absolute", "bottom-0");
        expect(document.querySelector("[data-subtitle-lift]")).toHaveStyle({
          transform: "translateY(calc(-1 * var(--controls-h, 0px)))",
        });

        await user.click(await word("Hafen"));
        expect(await screen.findByRole("dialog", { name: "Word: Hafen" })).toBeInTheDocument();
        await user.keyboard("{Escape}");
        await waitFor(() => expect(screen.queryByRole("dialog", { name: "Word: Hafen" })).toBeNull());

        await user.keyboard("f");
        expect(document.exitFullscreen).toHaveBeenCalled();
        await waitFor(() => expect(document.querySelector("[data-fullscreen]")).toBeNull());
        expect(screen.getByRole("link", { name: /Back to library/ })).toBeInTheDocument();
        expect((document.querySelector("[data-subtitle-lift]") as HTMLElement).style.transform).toBe("");
      });

      it("has no fullscreen button where the page can't go fullscreen", async () => {
        Object.defineProperty(document, "fullscreenEnabled", { configurable: true, get: () => false });
        await renderLine();
        expect(screen.queryByRole("button", { name: "Fullscreen (F)" })).toBeNull();
      });
    });

    describe("gestures", () => {
      const gestures = (word_gestures: Partial<UserPreferences["word_gestures"]>) => {
        api.preferences = {
          ...DEFAULT_PREFERENCES,
          word_gestures: { ...DEFAULT_PREFERENCES.word_gestures, ...word_gestures },
        };
      };

      it("saves the word on Shift+click by default, and keeps click and right-click as before", async () => {
        await renderLine();
        const user = userEvent.setup();
        await user.keyboard("{Shift>}");
        await user.click(await word("Hafen"));
        await user.keyboard("{/Shift}");
        expect(await screen.findByText('Saved "Hafen"')).toBeInTheDocument();
        expect(screen.queryByRole("dialog", { name: "Word: Hafen" })).toBeNull();

        fireEvent.contextMenu(await word("ruhig"));
        await waitFor(() => expect(api.statusChanges.at(-1)).toMatchObject({ lemma: "ruhig" }));
        await user.click(await word("Hafen"));
        expect(await screen.findByRole("dialog", { name: "Word: Hafen" })).toBeInTheDocument();
      });

      it("follows the chosen actions, from the mouse and the keyboard", async () => {
        gestures({ click: "details", right_click: "off", shift_click: "known" });
        await renderLine();
        const user = userEvent.setup();

        expect(fireEvent.contextMenu(await word("Hafen"))).toBe(true);
        expect(api.statusChanges).toEqual([]);

        (await word("Hafen")).focus();
        await user.keyboard("{Shift>}{Enter}{/Shift}");
        await waitFor(() => expect(api.statusChanges).toEqual([{ language: "de", lemma: "Hafen", status: "known" }]));

        await user.click(await word("ruhig"));
        const details = within(await screen.findByRole("complementary", { name: "Word details" }));
        expect(details.getByRole("heading", { level: 2, name: "ruhig" })).toBeInTheDocument();
        expect(screen.queryByRole("dialog", { name: "Word: ruhig" })).toBeNull();
      });

      it("does nothing on a click set to Off, and cycles the status when click is set to it", async () => {
        gestures({ click: "off", shift_click: "cycle" });
        await renderLine();
        const user = userEvent.setup();
        await user.click(await word("Hafen"));
        expect(screen.queryByRole("dialog", { name: "Word: Hafen" })).toBeNull();
        await user.keyboard("{Shift>}");
        await user.click(await word("Hafen"));
        await user.keyboard("{/Shift}");
        await waitFor(() => expect(api.statusChanges).toEqual([{ language: "de", lemma: "Hafen", status: "learning" }]));
      });

      it("opens the quick popup on hover without pausing, and hides the hover translation", async () => {
        gestures({ hover: "popup" });
        api.preferences = { ...api.preferences, pause_while_reading: false };
        const fake = await renderLine();
        const user = userEvent.setup();
        await user.click(screen.getByRole("button", { name: "Play (Space)" }));
        await user.hover(await word("Hafen"));
        expect(await screen.findByRole("dialog", { name: "Word: Hafen" }, { timeout: 2000 })).toBeInTheDocument();
        expect(fake.player.pause).not.toHaveBeenCalled();
        expect(screen.queryByRole("tooltip")).toBeNull();
      });
    });

    it("translates subtitle words on hover unless the setting is off", async () => {
      const user = userEvent.setup();
      await renderLine();
      await user.hover(await word("Hafen"));
      expect(await screen.findByRole("tooltip")).toHaveTextContent(/^Hafen · /);
      cleanup();

      api.preferences = { ...DEFAULT_PREFERENCES, hover_translation: false };
      await renderLine();
      await user.hover(await word("Hafen"));
      await new Promise((resolve) => setTimeout(resolve, 400));
      expect(screen.queryByRole("tooltip")).toBeNull();
    });

    it("marks filter matches in the transcript and keeps the status colour inside", async () => {
      await renderLine();
      const panel = await transcript();
      const user = userEvent.setup();
      await user.click(panel.getByRole("button", { name: "Filter lines" }));
      await user.type(panel.getByRole("searchbox", { name: "Filter lines" }), "hafen");
      const marks = await panel.findAllByText("Hafen", { selector: "mark span" });
      expect(marks[0]).toHaveClass("text-unknown-text");
      const box = panel.getByRole("searchbox", { name: "Filter lines" });
      await user.clear(box);
      await user.type(box, "harbour");
      const inTranslation = await panel.findAllByText("harbour", { selector: "mark" });
      expect(inTranslation[0]!.closest("[lang]")).toHaveAttribute("lang", "en");
    });

    it("colours words by status on the video and in the transcript", async () => {
      await renderLine();
      expect((await word("Hafen")).className).toContain("bg-unknown");
      expect((await word("ruhig")).className).toContain("bg-learning");
      expect((await word("weil")).className).not.toMatch(/bg-(unknown|learning)/);
      const row = (await transcript()).getAllByText(
        (_, element) => element?.tagName === "SPAN" && element.getAttribute("lang") === "de" && element.textContent === line.text,
      )[0]!;
      expect(within(row).getByText("Hafen")).toHaveClass("text-unknown-text");
      expect(within(row).getByText("ruhig")).toHaveClass("text-learning-text");
    });

    it("opens a popup on click, pauses while it's open and sets a status", async () => {
      const fake = await renderLine();
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Play (Space)" }));
      expect(fake.player.play).toHaveBeenCalledTimes(1);

      await user.click(await word("Hafen"));
      const popup = within(await screen.findByRole("dialog", { name: "Word: Hafen" }));
      expect(fake.player.pause).toHaveBeenCalled();
      expect(video().getByText("Paused while you read")).toBeInTheDocument();
      expect(await popup.findByText("harbour")).toBeInTheDocument();
      expect(popup.getByText("in this sentence")).toBeInTheDocument();
      expect(popup.getByText("noun")).toBeInTheDocument();
      expect(popup.getByTitle("Worth learning: common, not known yet")).toHaveTextContent("#2810");
      expect(popup.getByRole("button", { name: "Unknown" })).toHaveAttribute("aria-pressed", "true");
      expect(popup.getByRole("button", { name: "Save word" })).toBeEnabled();
      expect(await word("Hafen")).toHaveAttribute("aria-expanded", "true");

      await user.click(popup.getByRole("button", { name: "Known" }));
      expect(popup.getByRole("button", { name: "Known" })).toHaveAttribute("aria-pressed", "true");
      await waitFor(() =>
        expect(api.statusChanges).toEqual([{ language: "de", lemma: "Hafen", status: "known" }]),
      );

      await user.click(popup.getByRole("button", { name: "Close" }));
      await waitFor(() => expect(screen.queryByRole("dialog", { name: "Word: Hafen" })).toBeNull());
      expect(fake.player.play).toHaveBeenCalledTimes(2);
      expect((await word("Hafen")).className).not.toContain("bg-unknown");
    });

    it("moves the popup to another word without resuming, and shows a missing entry", async () => {
      const fake = await renderLine();
      const user = userEvent.setup();
      await user.click(await word("Hafen"));
      await screen.findByRole("dialog", { name: "Word: Hafen" });
      await user.click(await word("da"));
      const popup = within(await screen.findByRole("dialog", { name: "Word: da" }));
      expect(await popup.findByText("No dictionary entry for this word yet.")).toBeInTheDocument();
      expect(fake.player.play).not.toHaveBeenCalled();
      expect(video().queryByText("Paused while you read")).toBeNull();
    });

    it("cycles the status on right-click without opening anything", async () => {
      await renderLine();
      fireEvent.contextMenu(await word("ruhig"));
      expect((await word("ruhig")).className).not.toContain("bg-learning");
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(screen.getByRole("status")).toHaveTextContent("ruhig: Known");
      await waitFor(() =>
        expect(api.statusChanges).toEqual([{ language: "de", lemma: "ruhig", status: "known" }]),
      );
      fireEvent.contextMenu(await word("ruhig"));
      expect(screen.getByRole("status")).toHaveTextContent("ruhig: Unknown");
      await waitFor(() => expect(api.statusChanges.at(-1)).toEqual({ language: "de", lemma: "ruhig", status: "unknown" }));
    });

    it("puts the colour back when saving a status fails", async () => {
      await renderLine();
      api.failStatus = true;
      fireEvent.contextMenu(await word("Hafen"));
      expect(await screen.findByText("Couldn't save the word's status")).toBeInTheDocument();
      await waitFor(async () => expect((await word("Hafen")).className).toContain("bg-unknown"));
    });

    it("shows syllables and IPA, and loads phrases & related and etymology when their tabs open", async () => {
      await renderLine();
      const user = userEvent.setup();
      await user.click(await word("fangen"));
      const popup = within(await screen.findByRole("dialog", { name: "Word: anfangen" }));
      await user.click(await popup.findByRole("button", { name: "Details" }));
      const details = within(await screen.findByRole("complementary", { name: "Word details" }));

      const heading = details.getByRole("heading", { level: 2, name: "anfangen" });
      expect(heading).toHaveTextContent("an·fan·gen");
      expect(details.getByText("/ˈanˌfaŋən/")).toBeInTheDocument();
      expect(api.extrasCalls).toEqual([]);

      await user.click(details.getByRole("tab", { name: "Phrases & related" }));
      const phrases = within(await details.findByRole("region", { name: "Phrases" }));
      expect(phrases.getByRole("button", { name: "Search your library for von vorn anfangen" })).toHaveTextContent(
        "von vorn anfangento start overAI",
      );
      expect(details.getByRole("region", { name: "Synonyms" })).toHaveTextContent("startento start· less formal");
      expect(details.getByRole("region", { name: "Antonyms" })).toHaveTextContent("aufhörento stop");
      expect(details.getByRole("region", { name: "Related words" })).toHaveTextContent("Anfang · masculinestart, beginning#312");
      expect(details.getByText(/Sources: Wiktionary, OpenThesaurus \(CC BY-SA\)/)).toBeInTheDocument();
      expect(api.extrasCalls).toEqual(["related"]);

      await user.click(details.getByRole("tab", { name: "Etymology" }));
      expect(await details.findByRole("group", { name: "an- + fangen = anfangen" })).toHaveTextContent("prefixan-on, at");
      expect(api.extrasCalls).toEqual(["related", "etymology"]);

      await user.click(details.getByRole("tab", { name: "Phrases & related" }));
      await user.click(await details.findByRole("button", { name: "Search your library for beginnen" }));
      expect(useSearchOverlay.getState()).toMatchObject({ open: true, query: "beginnen", scope: "original" });
      useSearchOverlay.setState({ open: false, query: "" });
    });

    it("opens the full view from the popup, follows clicked words and goes back to the transcript", async () => {
      const fake = await renderLine();
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Play (Space)" }));
      await user.click(await word("fangen"));
      const popup = within(await screen.findByRole("dialog", { name: "Word: anfangen" }));
      await user.click(await popup.findByRole("button", { name: "Details" }));

      const details = within(await screen.findByRole("complementary", { name: "Word details" }));
      expect(screen.queryByRole("dialog", { name: "Word: anfangen" })).toBeNull();
      expect(screen.queryByRole("complementary", { name: "Transcript" })).toBeNull();
      expect(details.getByRole("heading", { level: 2, name: "anfangen" })).toBeInTheDocument();
      expect(details.getByText("separable")).toBeInTheDocument();
      expect(details.getByText("here: 1st person · plural · present · indicative")).toBeInTheDocument();
      expect(details.getByText("Found as one verb:").parentElement).toHaveTextContent(
        "Found as one verb:fangen…an=fangen (verb) + an (prefix)",
      );
      expect(details.getByText("to begin, to start")).toBeInTheDocument();
      expect(details.getByText("Der Film fängt um acht an.")).toHaveAttribute("lang", "de");

      await user.click(details.getByRole("tab", { name: "Forms" }));
      const present = within(details.getByRole("region", { name: "Present" }));
      expect(present.getByText("wir").parentElement).toHaveTextContent("wirfangen anIn this sentence");
      expect(details.getByText("hat angefangen")).toBeInTheDocument();
      expect(details.queryByText("ist angefangen")).toBeNull();
      expect(details.queryByText("anfange")).toBeNull();
      await user.click(details.getByRole("button", { name: /More forms/ }));
      expect(details.getByRole("region", { name: "Subjunctive I" })).toBeInTheDocument();
      expect(details.getByText("Source: Wiktionary (CC BY-SA)")).toBeInTheDocument();

      await user.click(details.getByRole("button", { name: "Known" }));
      await waitFor(() =>
        expect(api.statusChanges).toEqual([{ language: "de", lemma: "anfangen", status: "known" }]),
      );

      await user.click(await word("Hafen"));
      const next = within(await screen.findByRole("complementary", { name: "Word details" }));
      expect(await next.findByRole("heading", { level: 2, name: "Hafen" })).toBeInTheDocument();
      expect(next.queryByText("Found as one verb:")).toBeNull();
      await user.click(next.getByRole("tab", { name: "Forms" }));
      const declension = within(next.getByRole("region", { name: "Declension" }));
      expect(declension.getByText("In this sentence").parentElement).toHaveTextContent("dem HafenIn this sentence");
      expect(next.getByText("das Häfchen")).toBeInTheDocument();
      expect(screen.queryByRole("dialog")).toBeNull();

      await user.click(next.getByRole("button", { name: "Transcript" }));
      expect(await screen.findByRole("complementary", { name: "Transcript" })).toBeInTheDocument();
      expect(fake.player.play).toHaveBeenCalledTimes(2);
    });

    it("shows the verb phrase a word is part of and searches it in the library", async () => {
      await renderLine();
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Play (Space)" }));
      await user.click(await word("ruhig"));
      const popup = within(await screen.findByRole("dialog", { name: "Word: ruhig" }));
      await user.click(await popup.findByRole("button", { name: "Details" }));
      const details = within(await screen.findByRole("complementary", { name: "Word details" }));
      expect(details.getByText("Part of the phrase").parentElement).toHaveTextContent("Part of the phraseruhig sein— to be quiet");
      expect(details.getByText("Here:").parentElement).toHaveTextContent("Here:ruhig…ist");
      await user.click(details.getByRole("button", { name: "Find in your library" }));
      expect(useSearchOverlay.getState()).toMatchObject({ open: true, query: "ruhig sein", scope: "original" });
      act(() => useSearchOverlay.getState().setOpen(false));
    });

    it("lists the video's words in a Words tab; a word opens the popup, then details with its uses", async () => {
      const fake = await renderLine();
      const user = userEvent.setup();
      await user.click(screen.getByRole("tab", { name: "Words" }));
      const words = within(await screen.findByRole("complementary", { name: "Words" }));
      expect(screen.queryByRole("complementary", { name: "Transcript" })).toBeNull();
      expect(words.getByText("of the words in this video you know")).toBeInTheDocument();

      for (const band of words.getAllByRole("button", { expanded: false })) await user.click(band);
      await user.click(words.getByRole("button", { name: "Hafen" }));
      const popup = within(await screen.findByRole("dialog", { name: "Word: Hafen" }));
      await user.click(await popup.findByRole("button", { name: "Details" }));

      const details = within(await screen.findByRole("complementary", { name: "Word details" }));
      expect(await details.findByRole("heading", { level: 2, name: "Hafen" })).toBeInTheDocument();
      const uses = within(await details.findByRole("region", { name: "In this video" }));
      const first = uses.getAllByRole("button")[0]!;
      expect(within(first).getByText("Hafen")).toHaveProperty("tagName", "MARK");
      await user.click(first);
      const firstUse = mockWordUses(mockVideos[MOCK_VIDEO_IDS.normal]!.lines, "Hafen").uses[0]!;
      expect(fake.player.seekTo).toHaveBeenLastCalledWith(firstUse.start_ms / 1000);

      await user.click(details.getByRole("button", { name: "Words" }));
      expect(await screen.findByRole("complementary", { name: "Words" })).toBeInTheDocument();
      await user.click(screen.getByRole("tab", { name: "Transcript" }));
      expect(await screen.findByRole("complementary", { name: "Transcript" })).toBeInTheDocument();
    });

    it("opens a word's details from the link a search sends, at its first use from the start time", async () => {
      const lines = mockVideos[MOCK_VIDEO_IDS.normal]!.lines;
      const use = mockWordUses(lines, "Hafen").uses[0]!;
      renderWatch(MOCK_VIDEO_IDS.normal, fakePlayer(), use.start_ms, "Hafen");
      const details = within(await screen.findByRole("complementary", { name: "Word details" }));
      expect(await details.findByRole("heading", { level: 2, name: "Hafen" })).toBeInTheDocument();
    });

    it("saves a word from the popup once per line and shows it in the details", async () => {
      await renderLine();
      const user = userEvent.setup();
      await user.click(await word("Hafen"));
      const popup = within(await screen.findByRole("dialog", { name: "Word: Hafen" }));
      await user.click(await popup.findByRole("button", { name: "Save word" }));
      expect(await screen.findByText('Saved "Hafen"')).toBeInTheDocument();
      expect(await popup.findByRole("button", { name: "Saved from this line" })).toBeDisabled();
      expect(popup.getByRole("button", { name: "Learning" })).toHaveAttribute("aria-pressed", "true");
      expect((await word("Hafen")).className).toContain("bg-primary");

      await user.click(popup.getByRole("button", { name: "Details" }));
      const details = within(await screen.findByRole("complementary", { name: "Word details" }));
      expect(details.getByText("Saved from 1 place")).toBeInTheDocument();
      expect(details.getByRole("button", { name: "Saved from this line" })).toBeDisabled();
    });

    it("lists a saved word in the Saved tab and plays its moment", async () => {
      const fake = await renderLine();
      const user = userEvent.setup();
      await user.click(screen.getByRole("tab", { name: "Saved" }));
      expect(await screen.findByText(/No words saved from this video yet/)).toBeInTheDocument();
      await user.click(await word("Hafen"));
      const popup = within(await screen.findByRole("dialog", { name: "Word: Hafen" }));
      await user.click(await popup.findByRole("button", { name: "Save word" }));
      const saved = within(await screen.findByRole("complementary", { name: "Saved" }));
      expect(await saved.findByText("1 word saved from this video")).toBeInTheDocument();
      await user.keyboard("{Escape}");
      await user.click(saved.getByRole("button", { name: /^Play this moment/ }));
      expect(fake.player.seekTo).toHaveBeenLastCalledWith(line.start_ms / 1000);
    });

    it("edits a saved word's translation for this meaning and jumps back to where it was saved", async () => {
      const fake = await renderLine();
      const user = userEvent.setup();
      await user.click(await word("Hafen"));
      const popup = within(await screen.findByRole("dialog", { name: "Word: Hafen" }));
      await user.click(await popup.findByRole("button", { name: "Save word" }));
      await popup.findByRole("button", { name: "Saved from this line" });
      await user.click(popup.getByRole("button", { name: "Details" }));

      const details = within(await screen.findByRole("complementary", { name: "Word details" }));
      const saved = within(await details.findByRole("region", { name: "Saved from" }));
      expect(saved.getByText("Hafen").tagName).toBe("MARK");
      await user.click(saved.getByRole("button"));
      expect(fake.player.seekTo).toHaveBeenLastCalledWith(line.start_ms / 1000);

      await user.click(await details.findByRole("button", { name: "Edit your translation and note" }));
      const form = within(details.getByRole("form", { name: "Edit word" }));
      expect(form.getByText("Dictionary: harbour, port")).toBeInTheDocument();
      await user.type(form.getByRole("textbox", { name: /Your translation/ }), "port of Hamburg");
      await user.type(form.getByRole("textbox", { name: /Note/ }), "Hamburger Hafen");
      await user.click(form.getByRole("button", { name: /Save/ }));

      await waitFor(() =>
        expect(api.wordEdits).toEqual([
          {
            sense_translation: {
              entry_word: "Hafen",
              entry_pos: "noun",
              sense_index: 0,
              gloss: "harbour, port",
              text: "port of Hamburg",
            },
            note: "Hamburger Hafen",
          },
        ]),
      );
      expect(await details.findByText("Hamburger Hafen")).toBeInTheDocument();
      expect(details.getAllByText("port of Hamburg").length).toBeGreaterThan(0);
      expect(details.queryByRole("form", { name: "Edit word" })).toBeNull();
    });

    it("cancels editing with Escape without saving", async () => {
      await renderLine();
      const user = userEvent.setup();
      await user.click(await word("Hafen"));
      const popup = within(await screen.findByRole("dialog", { name: "Word: Hafen" }));
      await user.click(await popup.findByRole("button", { name: "Save word" }));
      await popup.findByRole("button", { name: "Saved from this line" });
      await user.click(popup.getByRole("button", { name: "Details" }));
      const details = within(await screen.findByRole("complementary", { name: "Word details" }));
      await user.click(await details.findByRole("button", { name: "Edit your translation and note" }));
      await user.type(details.getByRole("textbox", { name: /Your translation/ }), "x{Escape}");
      expect(details.queryByRole("form", { name: "Edit word" })).toBeNull();
      expect(api.wordEdits).toEqual([]);
    });

    it("shows the meaning in this sentence and lets the learner choose another sense", async () => {
      await renderLine();
      const user = userEvent.setup();
      await user.click(await word("ruhig"));
      const popup = within(await screen.findByRole("dialog", { name: "Word: ruhig" }));
      expect(await popup.findByText("in this sentence")).toBeInTheDocument();
      expect(popup.getByText("quiet")).toBeInTheDocument();

      await user.click(popup.getByRole("button", { name: "Details" }));
      const details = within(await screen.findByRole("complementary", { name: "Word details" }));
      expect(details.getByText("In this sentence")).toBeInTheDocument();
      expect(details.queryByRole("complementary", { name: "Usage" })).toBeNull();
      await user.click(details.getByRole("button", { name: "This one" }));
      await waitFor(() =>
        expect(api.senseChoices).toEqual([{ entry_word: "ruhig", entry_pos: "adjective", sense_index: 1 }]),
      );
      const picked = (await details.findByText("In this sentence")).closest("li")!;
      expect(within(picked).getByText("feel free to (as a particle)")).toBeInTheDocument();
      const usage = within(await within(picked).findByRole("complementary", { name: "Usage" }));
      expect(usage.getByText("colloquial")).toBeInTheDocument();
      expect(within(picked).getAllByText("colloquial")).toHaveLength(1);
    });
  });

  describe("when a line ends", () => {
    const lines = mockVideos[MOCK_VIDEO_IDS.normal]!.lines;
    const first = lines[0]!;
    const tick = () => act(() => new Promise((resolve) => setTimeout(resolve, 40)));

    async function playFromFirstLine() {
      const fake = renderWatch(MOCK_VIDEO_IDS.normal, fakePlayer(), first.start_ms + 100);
      const play = await screen.findByRole("button", { name: "Play (Space)" });
      await waitFor(() => expect(play).toBeEnabled());
      await firstLine(first.text);
      await userEvent.setup().click(play);
      fake.state.seconds = (first.end_ms - 60) / 1000;
      await tick();
      fake.state.seconds = (first.end_ms + 20) / 1000;
      return fake;
    }

    it("picks Normal, Pause or Repeat in the player settings and saves it", async () => {
      renderWatch(MOCK_VIDEO_IDS.normal);
      const user = userEvent.setup();
      const gear = await screen.findByRole("button", { name: "Player settings" });
      await waitFor(() => expect(gear).toBeEnabled());
      await user.click(gear);
      const modes = await screen.findByRole("radiogroup", { name: "When a line ends" });
      expect(within(modes).getByRole("radio", { name: "Normal" })).toBeChecked();
      await user.click(within(modes).getByRole("radio", { name: "Repeat" }));
      await waitFor(() => expect(api.preferences.line_end).toBe("repeat"));
      expect(within(modes).getByRole("radio", { name: "Repeat" })).toBeChecked();
    });

    it("cycles the mode with R and names it", async () => {
      renderWatch(MOCK_VIDEO_IDS.normal);
      await waitFor(() => expect(screen.getByRole("button", { name: "Play (Space)" })).toBeEnabled());
      fireEvent.keyDown(document.body, { code: "KeyR", key: "r" });
      expect(await screen.findByText("When a line ends: Pause")).toBeInTheDocument();
      await waitFor(() => expect(api.preferences.line_end).toBe("pause"));
      fireEvent.keyDown(document.body, { code: "KeyR", key: "r" });
      await waitFor(() => expect(api.preferences.line_end).toBe("repeat"));
    });

    it("pauses at the end of each line in Pause", async () => {
      api.preferences = { ...DEFAULT_PREFERENCES, line_end: "pause" };
      const fake = await playFromFirstLine();
      await waitFor(() => expect(fake.player.pause).toHaveBeenCalledTimes(1));
      expect(fake.player.seekTo).not.toHaveBeenCalled();
    });

    it("goes back to the start of the line in Repeat", async () => {
      api.preferences = { ...DEFAULT_PREFERENCES, line_end: "repeat" };
      const fake = await playFromFirstLine();
      await waitFor(() => expect(fake.player.seekTo).toHaveBeenLastCalledWith(first.start_ms / 1000));
      expect(fake.player.pause).not.toHaveBeenCalled();
    });

    it("keeps playing in Normal", async () => {
      const fake = await playFromFirstLine();
      await tick();
      expect(fake.player.pause).not.toHaveBeenCalled();
      expect(fake.player.seekTo).not.toHaveBeenCalled();
    });
  });

  describe("grammar breakdown", () => {
    const first = mockVideos[MOCK_VIDEO_IDS.normal]!.lines[0]!;

    it("opens from the line toolbar or G, pauses, shows case chips and closes with Esc, the button or play", async () => {
      const fake = fakePlayer();
      fake.state.seconds = (first.start_ms + 100) / 1000;
      renderWatch(MOCK_VIDEO_IDS.normal, fake, first.start_ms + 100);
      const user = userEvent.setup();
      const play = await screen.findByRole("button", { name: "Play (Space)" });
      await waitFor(() => expect(play).toBeEnabled());
      await user.click(play);
      await screen.findByRole("button", { name: "Pause (Space)" });
      const toggle = await screen.findByRole("button", { name: "Breakdown" });
      await user.click(toggle);
      expect(fake.player.pause).toHaveBeenCalledTimes(1);
      const line = within(await screen.findByRole("group", { name: "Grammar of this line" }));
      expect(line.getByRole("button", { name: /^mich: Accusative: “mich” only fits the accusative/ })).toHaveAttribute("data-solid");
      expect(line.getByRole("button", { name: /^Dieser Geruch: Nominative \(probably\)/ })).not.toHaveAttribute("data-solid");
      expect(line.getByText("t", { selector: "[data-ending]" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Breakdown" })).toHaveAttribute("aria-pressed", "true");
      const bar = within(screen.getByRole("region", { name: "Grammar in this line" }));
      expect(await bar.findByText("erinnert · 3rd ps. sg. · 2nd place · 4 phrases")).toBeInTheDocument();
      expect(bar.getByRole("list", { name: "Cases" })).toBeInTheDocument();

      act(() => (document.activeElement as HTMLElement | null)?.blur());
      fireEvent.keyDown(document.body, { code: "Escape", key: "Escape" });
      await waitFor(() => expect(screen.queryByRole("group", { name: "Grammar of this line" })).toBeNull());

      fireEvent.keyDown(document.body, { code: "KeyG", key: "g" });
      expect(await screen.findByRole("group", { name: "Grammar of this line" })).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Breakdown" }));
      await waitFor(() => expect(screen.queryByRole("group", { name: "Grammar of this line" })).toBeNull());

      await user.click(bar.getByRole("button", { name: /Grammar in this line/ }));
      expect(await screen.findByRole("group", { name: "Grammar of this line" })).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Play (Space)" }));
      await waitFor(() => expect(screen.queryByRole("group", { name: "Grammar of this line" })).toBeNull());
    });

    it("shows the article table with the phrase's cell marked", async () => {
      renderWatch(MOCK_VIDEO_IDS.normal, fakePlayer(), first.start_ms + 100);
      const user = userEvent.setup();
      const play = await screen.findByRole("button", { name: "Play (Space)" });
      await waitFor(() => expect(play).toBeEnabled());
      await screen.findByRole("button", { name: "Breakdown" });
      fireEvent.keyDown(document.body, { code: "KeyG", key: "g" });
      const line = within(await screen.findByRole("group", { name: "Grammar of this line" }));
      await user.click(line.getByRole("button", { name: /^auf dem Land\./ }));
      const table = within(await screen.findByRole("table", { name: "the" }));
      const marked = table.getAllByRole("cell").filter((cell) => cell.getAttribute("aria-current") === "true");
      expect(marked.map((cell) => cell.textContent)).toEqual(["dem"]);
      const indefinite = within(screen.getByRole("table", { name: "a" }));
      expect(indefinite.getAllByRole("cell").filter((cell) => cell.getAttribute("aria-current") === "true").map((c) => c.textContent)).toEqual(["einem"]);
    });
  });
});

