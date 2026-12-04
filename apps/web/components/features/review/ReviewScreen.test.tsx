import { render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { memoryStorage } from "@/helpers/tests/memory-storage";
import { createWrapper } from "@/helpers/tests/providers";
import { VideoPlayerFactoryContext } from "@/hooks/useVideoPlayer";
import type { VideoPlayer, VideoPlayerFactory } from "@/lib/watch/video-player";
import { MOCK_REVIEW_CARDS, mockGrade, mockReviewQueue, mockUndo, mockUpcoming, resetMockReview } from "@/mocks/fixtures/review";
import { mockUpdateVocabularyWord, mockVocabularyWord, resetMockVocabulary } from "@/mocks/fixtures/vocabulary";
import { mockLists, resetMockLists } from "@/mocks/fixtures/lists";
import ReviewScreen from "./ReviewScreen";

const calls: { grades: unknown[]; undos: string[]; edits: unknown[] } = { grades: [], undos: [], edits: [] };
const api = { empty: false, queries: [] as string[], upcoming: [] as string[], emptyAfterGrades: Infinity };

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

function fakePlayer() {
  const player: VideoPlayer = {
    play: vi.fn(),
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
  const factory: VideoPlayerFactory = vi.fn(async (_host, _options, events) => {
    setTimeout(() => events.onReady(), 0);
    return player;
  });
  return { player, factory };
}

beforeEach(() => {
  resetMockReview();
  resetMockVocabulary();
  calls.grades = [];
  calls.undos = [];
  calls.edits = [];
  api.empty = false;
  api.queries = [];
  api.upcoming = [];
  api.emptyAfterGrades = Infinity;
  resetMockLists();
  vi.stubGlobal("localStorage", memoryStorage());
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input), "http://localhost");
      if (url.pathname === "/api/lists") return json(mockLists());
      if (url.pathname === "/api/review/upcoming") {
        api.upcoming.push(url.search);
        return json(mockUpcoming());
      }
      if (url.pathname === "/api/review/queue" && url.searchParams.get("list") === MISSING_LIST) return json({ error: "List not found" }, 404);
      if (url.pathname === "/api/review/queue") api.queries.push(url.search);
      if (url.pathname === "/api/review/queue")
        return json(api.empty || calls.grades.length >= api.emptyAfterGrades ? { cards: [], due_count: 0 } : mockReviewQueue(Number(url.searchParams.get("limit"))));
      const grade = /^\/api\/review\/cards\/([^/]+)\/grade$/.exec(url.pathname);
      if (grade) {
        const body = JSON.parse(String(init?.body));
        calls.grades.push({ cardId: grade[1], ...body });
        return json(mockGrade(grade[1]!, body.rating));
      }
      const undo = /^\/api\/review\/cards\/([^/]+)\/undo$/.exec(url.pathname);
      if (undo) {
        calls.undos.push(undo[1]!);
        return json(mockUndo(undo[1]!));
      }
      const word = /^\/api\/vocabulary\/words\/([^/]+)$/.exec(url.pathname);
      if (word) {
        if (init?.method === "PATCH") {
          const body = JSON.parse(String(init.body));
          calls.edits.push(body);
          return json(mockUpdateVocabularyWord(word[1]!, body));
        }
        return json(mockVocabularyWord(word[1]!));
      }
      return json({ error: "not found" }, 404);
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const MISSING_LIST = "0190f3c2-7d1a-7c00-8f00-000000000999";

function renderReview(listId?: string) {
  const fake = fakePlayer();
  const Wrapper = createWrapper();
  render(
    <VideoPlayerFactoryContext.Provider value={fake.factory}>
      <Wrapper>
        <ReviewScreen listId={listId} />
      </Wrapper>
    </VideoPlayerFactoryContext.Provider>,
  );
  return fake;
}

const card = () => within(screen.getByRole("article"));

describe("ReviewScreen", () => {
  it("shows the clip and marked word, reveals the meanings and grades with the keyboard", async () => {
    const fake = renderReview();
    const user = userEvent.setup();
    expect(await screen.findByRole("article", { name: "Card 1" })).toBeInTheDocument();
    expect(card().getByText("Hafen", { selector: "mark" })).toBeInTheDocument();
    expect(card().queryByText("harbour, port")).toBeNull();

    await user.click(await card().findByRole("button", { name: "Play clip" }));
    expect(fake.player.seekTo).toHaveBeenCalledWith(9.605);
    expect(fake.player.play).toHaveBeenCalled();

    await user.click(screen.getByRole("heading", { name: "Review" }));
    await user.keyboard(" ");
    expect(card().getAllByText("harbour, port").length).toBeGreaterThan(0);
    expect(card().getByText("Das Schiff liegt im Hafen.")).toHaveAttribute("lang", "de");
    expect(screen.getByRole("button", { name: /^Good/ })).toHaveTextContent(/^Good.+ · 3$/);

    await user.keyboard("3");
    await screen.findByRole("article", { name: "Card 2" });
    await waitFor(() => expect(calls.grades).toEqual([expect.objectContaining({ cardId: MOCK_REVIEW_CARDS[0]!.card_id, rating: 3 })]));
    expect(card().getByText("fangen", { selector: "mark" })).toBeInTheDocument();
  });

  it("asks for the word from its meaning in the other direction and remembers it", async () => {
    renderReview();
    const user = userEvent.setup();
    await screen.findByRole("article", { name: "Card 1" });
    await user.click(screen.getByRole("radio", { name: "Meaning → German" }));
    expect(card().getByText("harbour, port")).toBeInTheDocument();
    expect(card().getByText("Which word is it?")).toBeInTheDocument();
    expect(card().queryByText("Hafen", { selector: "mark" })).toBeNull();
    expect(window.localStorage.getItem("review-direction")).toBe("meaning");
  });

  it("shows a dictionary-free AI card, then a summary with undo", async () => {
    renderReview();
    const user = userEvent.setup();
    for (const n of [1, 2]) {
      await screen.findByRole("article", { name: `Card ${n}` });
      await user.click(screen.getByRole("button", { name: /Show answer/ }));
      await user.click(screen.getByRole("button", { name: /^Good/ }));
    }
    await screen.findByRole("article", { name: "Card 3" });
    expect(card().getByText("Schulterblick")).toBeInTheDocument();
    await user.keyboard(" ");
    expect(card().getByText("Schulter + Blick · written by AI")).toBeInTheDocument();
    await user.keyboard("4");

    expect(await screen.findByRole("heading", { name: "Session done" })).toBeInTheDocument();
    expect(screen.getByText("cards reviewed").previousSibling).toHaveTextContent("3");
    await user.click(screen.getByRole("button", { name: /Undo last answer/ }));
    expect(await screen.findByRole("article", { name: "Card 3" })).toBeInTheDocument();
    expect(calls.undos).toEqual([MOCK_REVIEW_CARDS[2]!.card_id]);
    expect(screen.getByRole("button", { name: /^Easy/ })).toBeInTheDocument();
  });

  it("edits the card in place: translation for this meaning, note and a pinned clip", async () => {
    renderReview();
    const user = userEvent.setup();
    await screen.findByRole("article", { name: "Card 1" });
    await user.click(screen.getByRole("heading", { name: "Review" }));
    await user.keyboard("e");

    const form = within(await card().findByRole("form", { name: "Edit word" }));
    expect(form.getByText(/meaning 1: harbour, port/)).toBeInTheDocument();
    await user.type(form.getByRole("textbox", { name: /Your translation/ }), "port");
    await user.keyboard("3");
    expect(calls.grades).toEqual([]);
    await user.click(form.getByRole("combobox", { name: "Clip on the front" }));
    await user.click(await screen.findByRole("option", { name: "Always: Ein Tag in Hamburg: Hafen, Fischmarkt und Speicherstadt · 0:42" }));
    await user.type(form.getByRole("textbox", { name: /Note/ }), "Hamburg{Control>}{Enter}{/Control}");

    await waitFor(() =>
      expect(calls.edits).toEqual([
        {
          sense_translation: { entry_word: "Hafen", entry_pos: "noun", sense_index: 0, gloss: "harbour, port", text: "port3" },
          note: "Hamburg",
          front_connection_id: expect.any(String),
        },
      ]),
    );
    expect(
      await card().findByText((_, el) => el?.tagName === "P" && el.textContent === "Am Hafen gibt es frische Fischbrötchen."),
    ).toBeInTheDocument();
    await user.keyboard(" ");
    expect(card().getByText("port3", { selector: "p" })).toHaveTextContent("port3your translation");
    expect(card().getByText("Hamburg")).toBeInTheDocument();
    expect(card().getByRole("link", { name: "Open in video" })).toHaveAttribute(
      "href",
      `/watch/${MOCK_REVIEW_CARDS[0]!.front!.video_id}?t=42000`,
    );
  });

  it("opens the editor from the button and leaves the card unchanged on cancel", async () => {
    renderReview();
    const user = userEvent.setup();
    await screen.findByRole("article", { name: "Card 1" });
    await user.click(screen.getByRole("button", { name: /Edit card/ }));
    const form = within(await card().findByRole("form", { name: "Edit word" }));
    await user.click(form.getByRole("button", { name: "Cancel" }));
    expect(card().queryByRole("form")).toBeNull();
    expect(card().getByText("Hafen", { selector: "mark" })).toBeInTheDocument();
    expect(calls.edits).toEqual([]);
  });

  it("says when nothing is due", async () => {
    api.empty = true;
    renderReview();
    expect(await screen.findByRole("heading", { name: "Nothing to review right now" })).toBeInTheDocument();
  });

  it("reviews only the chosen list and names it", async () => {
    const [kitchen] = mockLists().lists.slice(1);
    renderReview(kitchen!.id);
    expect(await screen.findByRole("article", { name: "Card 1" })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Review · Kitchen"));
    expect(api.queries[0]).toBe(`?limit=20&list=${kitchen!.id}`);
  });

  it("says when nothing in the list is due and links to all words", async () => {
    api.empty = true;
    renderReview(mockLists().lists[2]!.id);
    expect(await screen.findByRole("heading", { name: "Nothing due in this list" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Review all words" })).toHaveAttribute("href", "/dashboard/study");
  });

  it("says when the list doesn't exist", async () => {
    renderReview(MISSING_LIST);
    expect(await screen.findByRole("heading", { name: "List not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Review all words" })).toBeInTheDocument();
  });

  it("sums the answer times, counts what is due tomorrow, lists missed words and practises them without grading", async () => {
    let now = 0;
    const clock = vi.spyOn(performance, "now").mockImplementation(() => now);
    api.emptyAfterGrades = 3;
    renderReview();
    const user = userEvent.setup();
    for (const [n, key] of [[1, "1"], [2, "3"], [3, "1"]] as const) {
      await screen.findByRole("article", { name: `Card ${n}` });
      now += 4 * 60_000;
      await user.keyboard(" ");
      await user.keyboard(key);
    }
    expect(await screen.findByRole("heading", { name: "Session done" })).toBeInTheDocument();
    expect(screen.getByText("time spent").previousSibling).toHaveTextContent("12 min");
    await waitFor(() => expect(screen.getByText("due tomorrow").previousSibling).toHaveTextContent(String(mockUpcoming().due_count)));
    expect(new Date(new URLSearchParams(api.upcoming[0]).get("until")!).getHours()).toBe(23);
    expect(within(screen.getByRole("list", { name: "Answers" })).getAllByRole("listitem").map((li) => li.textContent)).toEqual([
      "Again 2",
      "Hard 0",
      "Good 1",
      "Easy 0",
    ]);
    const missed = within(screen.getByRole("list", { name: "Words you missed" })).getAllByRole("listitem");
    expect(missed.map((li) => li.querySelector("b")!.textContent)).toEqual([
      MOCK_REVIEW_CARDS[0]!.word.lemma,
      MOCK_REVIEW_CARDS[2]!.word.lemma,
    ]);

    const graded = calls.grades.length;
    await user.click(screen.getByRole("button", { name: "Review the 2 missed again" }));
    expect(screen.getByText(/Practice ·/)).toHaveTextContent("Practice · 1 of 2");
    expect(screen.getByRole("article", { name: "Practice card 1" })).toBeInTheDocument();
    await user.keyboard(" ");
    await user.keyboard(" ");
    expect(screen.getByRole("article", { name: "Practice card 2" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Show answer/ }));
    await user.click(screen.getByRole("button", { name: /Finish/ }));
    expect(screen.getByRole("heading", { name: "Practice done" })).toBeInTheDocument();
    expect(calls.grades).toHaveLength(graded);
    await user.click(screen.getByRole("button", { name: "Back to the summary" }));
    expect(screen.getByRole("heading", { name: "Session done" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Undo last answer/ }));
    await screen.findByRole("article", { name: "Card 3" });
    now += 60_000;
    await user.keyboard("4");
    expect(await screen.findByRole("heading", { name: "Session done" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Review the missed word again" })).toBeInTheDocument();
    expect(screen.getByText("time spent").previousSibling).toHaveTextContent("9 min");
    clock.mockRestore();
  });
});

