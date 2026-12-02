import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { SearchPage } from "@linguastream/contracts";
import { createWrapper } from "@/helpers/tests/providers";
import { VideoPlayerFactoryContext } from "@/hooks/useVideoPlayer";
import { useSearchOverlay } from "@/lib/search/overlay-store";
import type { VideoPlayerFactory } from "@/lib/watch/video-player";
import { mockSearch } from "@/mocks/fixtures/search";
import { MOCK_VIDEO_IDS, mockVideos } from "@/mocks/fixtures/watch";
import SearchButton from "./SearchButton";
import SearchOverlay from "./SearchOverlay";

const nav = vi.hoisted(() => ({ pathname: "/dashboard/personal", push: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: nav.push }),
  usePathname: () => nav.pathname,
}));

const api = {
  fail: false,
  saveFail: false,
  override: null as ((q: string, page: number) => SearchPage) | null,
  calls: [] as string[],
  saves: [] as string[],
};

function stubApi() {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input), "http://localhost");
      if (url.pathname.endsWith("/save")) {
        api.saves.push(url.pathname);
        if (api.saveFail) return new Response(JSON.stringify({ error: "boom" }), { status: 500 });
        const lemma = url.pathname.split("/").at(-2) === "999" ? "x" : "Hafen";
        return new Response(
          JSON.stringify({ language: "de", lemma, status: "learning", connections: 1, already_saved: false }),
          { status: 200 },
        );
      }
      if (url.pathname !== "/api/library/search") return new Response("{}", { status: 404 });
      api.calls.push(url.search);
      if (api.fail) return new Response(JSON.stringify({ error: "boom" }), { status: 500 });
      const q = url.searchParams.get("q")!;
      const page = Number(url.searchParams.get("page") ?? 0);
      const exact = url.searchParams.get("exact") === "1";
      const body = api.override ? api.override(q, page) : mockSearch(q, page, exact);
      return new Response(JSON.stringify(body), { status: 200 });
    }),
  );
}

const factory: VideoPlayerFactory = vi.fn(async (_host, _options, events) => {
  setTimeout(() => events.onReady(), 0);
  return {
    play: vi.fn(() => events.onPlayingChange(true)),
    pause: vi.fn(() => events.onPlayingChange(false)),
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

function renderOverlay() {
  const Wrapper = createWrapper();
  const ui = () => (
    <VideoPlayerFactoryContext.Provider value={factory}>
      <Wrapper>
        <SearchButton />
        <SearchOverlay />
      </Wrapper>
    </VideoPlayerFactoryContext.Provider>
  );
  const { rerender } = render(ui());
  return () => rerender(ui());
}

async function searchFor(text: string) {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: /Search your videos/ }));
  await user.type(await screen.findByRole("combobox", { name: "Search your videos" }), text);
  return user;
}

const dialog = () => within(screen.getByRole("dialog", { name: "Search your videos" }));

beforeEach(() => {
  api.fail = false;
  api.saveFail = false;
  api.override = null;
  api.calls = [];
  api.saves = [];
  nav.push.mockClear();
  vi.mocked(factory).mockClear();
  useSearchOverlay.setState({ open: false, query: "", exact: false });
  Element.prototype.scrollIntoView = vi.fn();
  stubApi();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("SearchOverlay", () => {
  it("opens with Ctrl+K and Cmd+K and closes with Escape", async () => {
    renderOverlay();
    fireEvent.keyDown(window, { code: "KeyK", key: "k", ctrlKey: true });
    expect(await screen.findByRole("dialog", { name: "Search your videos" })).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole("combobox"), { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    fireEvent.keyDown(window, { code: "KeyK", key: "k", metaKey: true });
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText(/One word finds all its forms/)).toBeInTheDocument();
  });

  it("shows a word with its forms, then its clips with the words marked", async () => {
    renderOverlay();
    await searchFor("Hafen");
    const word = within(await dialog().findByRole("region", { name: "Word" }));
    expect(word.getByText("Hafen", { selector: "b" })).toBeInTheDocument();
    expect(word.getByText("Unknown")).toBeInTheDocument();
    const expected = mockSearch("Hafen", 0);
    expect(dialog().getByText("IN YOUR VIDEOS")).toBeInTheDocument();
    const options = dialog().getAllByRole("option");
    expect(options).toHaveLength(expected.items.length);
    expect(within(options[0]!).getAllByText("Hafen", { selector: "mark" }).length).toBeGreaterThan(0);
    expect(dialog().getByText(expected.total > 20 ? `1–20 of ${expected.total}` : `${expected.total} clips`)).toBeInTheDocument();
    expect(word.getByRole("link", { name: "Details" })).toHaveAttribute(
      "href",
      `/watch/${expected.items[0]!.video_id}?t=${expected.items[0]!.start_ms}&word=Hafen`,
    );
  });

  it("groups a phrase into exact matches and matches found through the translation", async () => {
    renderOverlay();
    await searchFor("the harbour");
    expect(await dialog().findByText("IN YOUR TRANSLATION")).toBeInTheDocument();
    const first = dialog().getAllByRole("option")[0]!;
    expect(within(first).getByText("harbour", { selector: "mark" })).toBeInTheDocument();
  });

  it("moves with the arrow keys and opens the selected clip with Enter", async () => {
    renderOverlay();
    const user = await searchFor("Hafen");
    const options = await dialog().findAllByRole("option");
    expect(options[0]).toHaveAttribute("aria-selected", "true");
    await user.keyboard("{ArrowDown}");
    expect(dialog().getAllByRole("option")[1]).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("combobox")).toHaveAttribute("aria-activedescendant", "search-clip-1");
    await user.keyboard("{ArrowUp}{ArrowUp}{Enter}");
    const clip = mockSearch("Hafen", 0).items[0]!;
    expect(nav.push).toHaveBeenCalledWith(`/watch/${clip.video_id}?t=${clip.start_ms}`);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("pages through the clips 20 at a time with numbered pages", async () => {
    const base = mockSearch("Hafen", 0).items[0]!;
    api.override = (q, page) => ({
      query: q,
      word: null,
      items: Array.from({ length: page < 19 ? 20 : 5 }, (_, k) => ({ ...base, line_index: page * 20 + k })),
      page,
      page_size: 20,
      total: 385,
    });
    renderOverlay();
    const user = await searchFor("der");
    expect(await dialog().findAllByRole("option")).toHaveLength(20);
    expect(dialog().getByText("1–20 of 385")).toBeInTheDocument();
    const pages = within(dialog().getByRole("navigation", { name: "Pages" }));
    expect(pages.getAllByRole("button").map((b) => b.textContent || b.getAttribute("aria-label"))).toEqual([
      "Previous page", "1", "2", "3", "4", "20", "Next page",
    ]);
    expect(pages.getByRole("button", { name: "Previous page" })).toBeDisabled();
    await user.keyboard("{ArrowDown}");
    await user.click(pages.getByRole("button", { name: "Page 20" }));
    await waitFor(() => expect(dialog().getByText("381–385 of 385")).toBeInTheDocument());
    expect(dialog().getAllByRole("option")).toHaveLength(5);
    expect(dialog().getAllByRole("option")[0]).toHaveAttribute("aria-selected", "true");
    expect(api.calls.at(-1)).toContain("page=19");
    expect(within(dialog().getByRole("navigation", { name: "Pages" })).getByRole("button", { name: "Next page" })).toBeDisabled();
  });

  it("says when nothing matches, and offers to try again after an error", async () => {
    renderOverlay();
    const user = await searchFor("Zzyzx");
    expect(await dialog().findByText("No clips with “Zzyzx” in your videos.")).toBeInTheDocument();
    api.fail = true;
    await user.type(screen.getByRole("combobox"), "q");
    expect(await dialog().findByRole("alert")).toHaveTextContent("Search didn't work.");
    api.fail = false;
    await user.click(dialog().getByRole("button", { name: "Try again" }));
    expect(await dialog().findByText("No clips with “Zzyzxq” in your videos.")).toBeInTheDocument();
  });

  it("creates a player only when a clip's play button is pressed", async () => {
    renderOverlay();
    const user = await searchFor("Hafen");
    const first = (await dialog().findAllByRole("option"))[0]!;
    expect(factory).not.toHaveBeenCalled();
    await user.click(within(first).getByRole("button", { name: /^Play this clip/ }));
    await waitFor(() => expect(factory).toHaveBeenCalledTimes(1));
    const clip = mockSearch("Hafen", 0).items[0]!;
    expect(vi.mocked(factory).mock.calls[0]![1]).toEqual({
      youtubeVideoId: mockVideos[MOCK_VIDEO_IDS.normal]!.video.youtube_video_id,
      startSeconds: clip.start_ms / 1000,
    });
    await act(async () => {});
  });

  it("searches exact forms with the Exact button or Alt+E, and remembers the choice", async () => {
    renderOverlay();
    const user = await searchFor("Hafen");
    await dialog().findAllByRole("option");
    const button = dialog().getByRole("button", { name: "Exact" });
    expect(button).toHaveAttribute("aria-pressed", "false");
    await user.click(button);
    expect(button).toHaveAttribute("aria-pressed", "true");
    await waitFor(() => expect(api.calls.at(-1)).toContain("exact=1"));
    const expected = mockSearch("Hafen", 0, true);
    expect(await dialog().findAllByRole("option")).toHaveLength(expected.items.length);
    expect(JSON.parse(localStorage.getItem("linguastream-search")!).state).toEqual({ exact: true });

    fireEvent.keyDown(screen.getByRole("combobox"), { code: "KeyE", key: "´", altKey: true });
    expect(button).toHaveAttribute("aria-pressed", "false");
    expect(JSON.parse(localStorage.getItem("linguastream-search")!).state).toEqual({ exact: false });
  });

  it("makes a card from a word match with the button or Ctrl+Enter, then shows it saved", async () => {
    renderOverlay();
    const user = await searchFor("Hafen");
    const options = await dialog().findAllByRole("option");
    const [first, second] = mockSearch("Hafen", 0).items;
    await user.click(within(options[0]!).getByRole("button", { name: "Make card" }));
    expect(api.saves).toEqual([`/api/videos/${first!.video_id}/lines/${first!.line_index}/words/${first!.word_i}/save`]);
    expect(await within(dialog().getAllByRole("option")[0]!).findByText("Saved")).toBeInTheDocument();
    expect(within(dialog().getAllByRole("option")[0]!).queryByRole("button", { name: "Make card" })).toBeNull();
    expect(within(dialog().getByRole("region", { name: "Word" })).getByText("Learning")).toBeInTheDocument();

    fireEvent.keyDown(screen.getByRole("combobox"), { key: "ArrowDown" });
    fireEvent.keyDown(screen.getByRole("combobox"), { key: "Enter", ctrlKey: true });
    await waitFor(() => expect(api.saves).toHaveLength(2));
    expect(api.saves[1]).toBe(`/api/videos/${second!.video_id}/lines/${second!.line_index}/words/${second!.word_i}/save`);
    expect(nav.push).not.toHaveBeenCalled();
  });

  it("picks a word to save on a phrase match, matched words first", async () => {
    const base = mockSearch("Hafen", 0).items[0]!;
    const words = [
      { i: 3, text: "Hafen", lemma: "Hafen", matched: true, saved: false },
      { i: 0, text: "Wir", lemma: "wir", matched: false, saved: true },
      { i: 1, text: "fangen", lemma: "anfangen", matched: false, saved: false },
    ];
    api.override = (q, page) => ({
      query: q,
      word: null,
      items: [{ ...base, match: "phrase", word_i: null, words }],
      page,
      page_size: 20,
      total: 1,
    });
    renderOverlay();
    const user = await searchFor("am Hafen");
    const option = (await dialog().findAllByRole("option"))[0]!;
    fireEvent.keyDown(screen.getByRole("combobox"), { key: "Enter", metaKey: true });
    const group = within(await within(option).findByRole("group", { name: "Pick a word to save" }));
    expect(group.getAllByRole("button").map((b) => b.getAttribute("aria-label"))).toEqual(["Save Hafen", "Wir, saved", "Save fangen"]);
    expect(group.getByRole("button", { name: "Wir, saved" })).toBeDisabled();
    expect(api.saves).toEqual([]);
    await user.click(group.getByRole("button", { name: "Save Hafen" }));
    expect(api.saves).toEqual([`/api/videos/${base.video_id}/lines/${base.line_index}/words/3/save`]);
    expect(await group.findByRole("button", { name: "Hafen, saved" })).toBeDisabled();
    await user.click(within(option).getByRole("button", { name: "Make card" }));
    expect(within(option).queryByRole("group")).toBeNull();
  });

  it("shows clips already saved from their line, and a failed save", async () => {
    const base = mockSearch("Hafen", 0).items[0]!;
    const saved = { ...base, words: base.words.map((w) => (w.i === base.word_i ? { ...w, saved: true } : w)) };
    api.override = (q, page) => ({ query: q, word: null, items: [saved, { ...base, line_index: 99 }], page, page_size: 20, total: 2 });
    api.saveFail = true;
    renderOverlay();
    const user = await searchFor("Hafen");
    const [first, second] = await dialog().findAllByRole("option");
    expect(within(first!).getByText("Saved")).toBeInTheDocument();
    await user.hover(second!);
    await user.click(within(second!).getByRole("button", { name: "Make card" }));
    expect(await within(second!).findByRole("button", { name: "Couldn't save" })).toBeEnabled();
  });

  it("keeps the query while the page stays and clears it when the page changes", async () => {
    const rerender = renderOverlay();
    await searchFor("Hafen");
    rerender();
    expect(useSearchOverlay.getState().query).toBe("Hafen");
    nav.pathname = "/dashboard/decks";
    rerender();
    expect(useSearchOverlay.getState().query).toBe("");
    nav.pathname = "/dashboard/personal";
  });
});
