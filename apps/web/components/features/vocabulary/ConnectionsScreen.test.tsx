import type { WordConnection, WordConnections } from "@linguastream/contracts";
import { render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createWrapper } from "@/helpers/tests/providers";
import { VideoPlayerFactoryContext } from "@/hooks/useVideoPlayer";
import type { VideoPlayerFactory } from "@/lib/watch/video-player";
import ConnectionsScreen, { meaningCounts } from "./ConnectionsScreen";

vi.mock("next/navigation", () => ({ useRouter: () => ({ back: vi.fn(), push: vi.fn() }) }));

const WORD = "0190f3c2-7d1a-7c00-8a00-0000000000aa";
const V1 = "0190f3c2-7d1a-7c00-8a00-000000000001";
const V2 = "0190f3c2-7d1a-7c00-8a00-000000000002";
const C1 = "0190f3c2-7d1a-7c00-8a00-0000000000c1";
const C2 = "0190f3c2-7d1a-7c00-8a00-0000000000c2";

const place = (over: Partial<WordConnection>): WordConnection => ({
  id: `0190f3c2-7d1a-7c00-8a00-${String(over.start_ms ?? 17_000).padStart(12, "0")}`,
  start_ms: 17_000,
  end_ms: 21_000,
  sentence: "Man sollte es unbedingt warm essen.",
  translation: "You really should eat it warm.",
  marks: [{ start: 14, end: 23 }],
  meaning: null,
  ...over,
});

const absolutely = { entry_word: "unbedingt", entry_pos: "adv", sense_index: 0, gloss: "absolutely" };

function fixture(page: number): WordConnections {
  const videos: WordConnections["videos"] = [
    {
      video_id: V1,
      youtube_video_id: "yt1",
      title: "Ein Tag in Hamburg",
      channel_name: "Nordlicht Reisen",
      removed: false,
      connections: [
        place({ id: C1, meaning: absolutely }),
        place({ start_ms: 482_000, end_ms: 485_000, sentence: "Das müsst ihr unbedingt probieren.", marks: [{ start: 14, end: 23 }], meaning: absolutely }),
      ],
    },
    {
      video_id: V2,
      youtube_video_id: "yt2",
      title: "Kochen mit Oma",
      channel_name: "Omas Küche",
      removed: false,
      connections: [
        place({ start_ms: 880_000, end_ms: 884_000, sentence: "Nicht unbedingt.", marks: [{ start: 6, end: 15 }], meaning: { ...absolutely, sense_index: 1, gloss: "not necessarily" } }),
      ],
    },
    {
      video_id: null,
      youtube_video_id: null,
      title: "Removed videos",
      channel_name: null,
      removed: true,
      connections: [place({ id: C2, start_ms: 3000, sentence: "Weg unbedingt.", marks: [{ start: 4, end: 13 }] })],
    },
  ];
  const shown = videos
    .map((video) => ({ ...video, connections: video.connections.filter((c) => !api.empty && !api.deleted.has(c.id)) }))
    .filter((video) => video.connections.length > 0);
  const size = api.pageSize;
  return {
    word_id: WORD,
    lemma: "unbedingt",
    total: 4 - api.deleted.size,
    page,
    page_size: size,
    video_total: shown.length,
    videos: shown.slice(page * size, page * size + size),
  };
}

const api = { fail: false, missing: false, empty: false, pageSize: 3, calls: [] as string[], deleted: new Set<string>() };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

beforeEach(() => {
  api.fail = false;
  api.missing = false;
  api.empty = false;
  api.calls = [];
  api.pageSize = 3;
  api.deleted = new Set();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input), "http://localhost");
      const method = init?.method ?? "GET";
      api.calls.push(`${method} ${url.pathname}${url.search}`);
      if (api.missing) return json({ error: "Word not found" }, 404);
      if (url.pathname === `/api/vocabulary/words/${WORD}`)
        return json({
          word_id: WORD, own_translation: null, sense_translations: [], note: null, language: "de", lemma: "unbedingt",
          status: "learning", front_connection_id: null, places: [], places_total: 2,
        });
      if (url.pathname === `/api/vocabulary/words/${WORD}/connections`)
        return json(fixture(Number(url.searchParams.get("page") ?? 0)));
      const del = /\/connections\/([^/]+)$/.exec(url.pathname);
      if (del && method === "DELETE") {
        if (api.fail) return json({ error: "boom" }, 500);
        api.deleted.add(del[1]!);
        return json({ word_id: WORD, connections: 4 - api.deleted.size });
      }
      return json({ error: "not found" }, 404);
    }),
  );
});

afterEach(() => vi.unstubAllGlobals());

const factory: VideoPlayerFactory = vi.fn(async (_host, _options, events) => {
  setTimeout(() => events.onReady(), 0);
  return {
    play: vi.fn(() => events.onPlayingChange(true)),
    pause: vi.fn(),
    seekTo: vi.fn(),
    getCurrentTime: () => 0,
    getDuration: () => 600,
    setPlaybackRate: vi.fn(),
    setVolume: vi.fn(),
    mute: vi.fn(),
    unMute: vi.fn(),
    destroy: vi.fn(),
  };
});

function renderScreen() {
  const Wrapper = createWrapper();
  render(
    <VideoPlayerFactoryContext.Provider value={factory}>
      <Wrapper>
        <ConnectionsScreen wordId={WORD} />
      </Wrapper>
    </VideoPlayerFactoryContext.Provider>,
  );
  return userEvent.setup();
}

const group = (title: string) => within(screen.getByRole("region", { name: title }));

describe("ConnectionsScreen", () => {
  it("shows the word, how many connections it has and them grouped by video with the word marked", async () => {
    renderScreen();
    expect(await screen.findByRole("heading", { level: 1, name: "unbedingt" })).toBeInTheDocument();
    expect(screen.getByText("4 connections")).toBeInTheDocument();
    expect(screen.queryByRole("radiogroup")).toBeNull();
    expect(screen.queryByRole("checkbox")).toBeNull();
    const hamburg = group("Ein Tag in Hamburg");
    expect(hamburg.getByText("Nordlicht Reisen · 2 connections")).toBeInTheDocument();
    expect(hamburg.getAllByText("unbedingt", { selector: "b" })).toHaveLength(2);
    expect(hamburg.getAllByText("meaning: absolutely")).toHaveLength(2);
    expect(screen.getByText("absolutely ×2 · not necessarily ×1")).toBeInTheDocument();
  });

  it("deletes a connection from its menu, and puts it back when that fails", async () => {
    const user = renderScreen();
    await screen.findByRole("region", { name: "Ein Tag in Hamburg" });
    await user.click(group("Ein Tag in Hamburg").getByRole("button", { name: "More actions: 0:17" }));
    await user.click(await screen.findByRole("menuitem", { name: "Delete connection" }));
    expect(api.calls).toContain(`DELETE /api/vocabulary/words/${WORD}/connections/${C1}`);
    await waitFor(() => expect(group("Ein Tag in Hamburg").getAllByRole("listitem")).toHaveLength(1));
    await waitFor(() => expect(screen.getByText("3 connections")).toBeInTheDocument());

    api.fail = true;
    await user.click(group("Kochen mit Oma").getByRole("button", { name: "More actions: 14:40" }));
    await user.click(await screen.findByRole("menuitem", { name: "Delete connection" }));
    await waitFor(() => expect(screen.getByRole("region", { name: "Kochen mit Oma" })).toBeInTheDocument());
    expect(screen.getByText("3 connections")).toBeInTheDocument();
  });

  it("plays the selected connection in the preview and can't play removed videos", async () => {
    const user = renderScreen();
    await screen.findByRole("region", { name: "Ein Tag in Hamburg" });
    expect(group("Removed videos").getByRole("button", { name: /^Play/ })).toBeDisabled();
    expect(group("Removed videos").getByRole("button", { name: "More actions: 0:03" })).toBeEnabled();
    await user.click(group("Kochen mit Oma").getByRole("button", { name: "Play 14:40" }));
    const preview = within(screen.getByRole("complementary"));
    expect(preview.getByText("Kochen mit Oma · 14:40–14:44")).toBeInTheDocument();
    await waitFor(() => expect(factory).toHaveBeenCalled());
  });

  it("pages by video", async () => {
    api.pageSize = 2;
    const user = renderScreen();
    await screen.findByRole("region", { name: "Ein Tag in Hamburg" });
    await user.click(screen.getByRole("button", { name: "Page 2" }));
    expect(await screen.findByRole("region", { name: "Removed videos" })).toBeInTheDocument();
    expect(api.calls.at(-1)).toContain("page=1");
  });

  it("practises the connections without grading anything", async () => {
    const user = renderScreen();
    await screen.findByRole("region", { name: "Ein Tag in Hamburg" });
    await user.click(screen.getByRole("button", { name: "Practise these 4 connections" }));
    const practice = within(screen.getByRole("region", { name: "Practice" }));
    expect(practice.getByText("1 of 4 · Ein Tag in Hamburg")).toBeInTheDocument();
    expect(practice.getByLabelText("hidden word")).toBeInTheDocument();
    await user.click(practice.getByRole("button", { name: "Show" }));
    expect(practice.getByText("Meaning: absolutely")).toBeInTheDocument();
    for (let k = 0; k < 3; k++) {
      await user.click(practice.getByRole("button", { name: "Next" }));
      await user.click(practice.getByRole("button", { name: "Show" }));
    }
    expect(practice.getByText("This clip's video was removed.")).toBeInTheDocument();
    await user.click(practice.getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("region", { name: "Practice" })).toBeNull();
    expect(api.calls.some((c) => c.includes("/review/"))).toBe(false);
  });

  it("says when there are no connections", async () => {
    api.empty = true;
    renderScreen();
    expect(await screen.findByText(/No connections yet/)).toBeInTheDocument();
  });

  it("says when the word isn't the user's", async () => {
    api.missing = true;
    renderScreen();
    expect(await screen.findByText("This word isn't in your vocabulary.")).toBeInTheDocument();
  });

  it("counts meanings, most used first", () => {
    const m = (gloss: string | null) => place({ meaning: { ...absolutely, gloss } });
    expect(meaningCounts([m("b"), m("a"), m("b"), m(null), place({})])).toEqual([["b", 2], ["a", 1]]);
  });
});
