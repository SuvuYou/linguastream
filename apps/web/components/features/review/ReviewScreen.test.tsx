import { render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { memoryStorage } from "@/helpers/tests/memory-storage";
import { createWrapper } from "@/helpers/tests/providers";
import { VideoPlayerFactoryContext } from "@/hooks/useVideoPlayer";
import type { VideoPlayer, VideoPlayerFactory } from "@/lib/watch/video-player";
import { MOCK_REVIEW_CARDS, mockGrade, mockReviewQueue, mockUndo, resetMockReview } from "@/mocks/fixtures/review";
import ReviewScreen from "./ReviewScreen";

const calls: { grades: unknown[]; undos: string[] } = { grades: [], undos: [] };
const api = { empty: false };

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
  calls.grades = [];
  calls.undos = [];
  api.empty = false;
  vi.stubGlobal("localStorage", memoryStorage());
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input), "http://localhost");
      if (url.pathname === "/api/review/queue")
        return json(api.empty ? { cards: [], due_count: 0 } : mockReviewQueue(Number(url.searchParams.get("limit"))));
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
      return json({ error: "not found" }, 404);
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function renderReview() {
  const fake = fakePlayer();
  const Wrapper = createWrapper();
  render(
    <VideoPlayerFactoryContext.Provider value={fake.factory}>
      <Wrapper>
        <ReviewScreen />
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
    expect(screen.getByText(/You reviewed/)).toHaveTextContent("You reviewed 3 cards.");
    await user.click(screen.getByRole("button", { name: /Undo last answer/ }));
    expect(await screen.findByRole("article", { name: "Card 3" })).toBeInTheDocument();
    expect(calls.undos).toEqual([MOCK_REVIEW_CARDS[2]!.card_id]);
    expect(screen.getByRole("button", { name: /^Easy/ })).toBeInTheDocument();
  });

  it("says when nothing is due", async () => {
    api.empty = true;
    renderReview();
    expect(await screen.findByRole("heading", { name: "Nothing to review right now" })).toBeInTheDocument();
  });
});
