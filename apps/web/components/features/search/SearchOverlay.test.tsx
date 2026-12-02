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

const api = { fail: false, override: null as ((q: string, page: number) => SearchPage) | null, calls: [] as string[] };

function stubApi() {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input), "http://localhost");
      if (url.pathname !== "/api/library/search") return new Response("{}", { status: 404 });
      api.calls.push(url.search);
      if (api.fail) return new Response(JSON.stringify({ error: "boom" }), { status: 500 });
      const q = url.searchParams.get("q")!;
      const page = Number(url.searchParams.get("page") ?? 0);
      return new Response(JSON.stringify((api.override ?? mockSearch)(q, page)), { status: 200 });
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
  api.override = null;
  api.calls = [];
  nav.push.mockClear();
  vi.mocked(factory).mockClear();
  useSearchOverlay.setState({ open: false, query: "" });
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
    expect(dialog().getByText(`IN YOUR VIDEOS · ${expected.items.length}`)).toBeInTheDocument();
    const options = dialog().getAllByRole("option");
    expect(options).toHaveLength(expected.items.length);
    expect(within(options[0]!).getAllByText("Hafen", { selector: "mark" }).length).toBeGreaterThan(0);
    expect(dialog().getByText(`${expected.total} clips`)).toBeInTheDocument();
    expect(word.getByRole("link", { name: "Details" })).toHaveAttribute(
      "href",
      `/watch/${expected.items[0]!.video_id}?t=${expected.items[0]!.start_ms}&word=Hafen`,
    );
  });

  it("groups a phrase into exact matches and matches found through the translation", async () => {
    renderOverlay();
    await searchFor("the harbour");
    expect(await dialog().findByText(/^IN YOUR TRANSLATION · \d+$/)).toBeInTheDocument();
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

  it("loads the next page when the list is scrolled to its end", async () => {
    const base = mockSearch("Hafen", 0).items[0]!;
    api.override = (q, page) => ({
      query: q,
      word: null,
      items: Array.from({ length: page === 0 ? 20 : 5 }, (_, k) => ({ ...base, line_index: page * 20 + k })),
      page,
      page_size: 20,
      total: 25,
    });
    renderOverlay();
    await searchFor("Hafen");
    expect(await dialog().findAllByRole("option")).toHaveLength(20);
    const list = dialog().getByRole("listbox").parentElement!;
    Object.defineProperties(list, { scrollHeight: { value: 2000 }, clientHeight: { value: 500 }, scrollTop: { value: 1450, writable: true } });
    fireEvent.scroll(list);
    await waitFor(() => expect(dialog().getAllByRole("option")).toHaveLength(25));
    expect(api.calls.at(-1)).toContain("page=1");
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
