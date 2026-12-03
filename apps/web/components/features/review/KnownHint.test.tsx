import { render, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createWrapper } from "@/helpers/tests/providers";
import { MOCK_REVIEW_CARDS } from "@/mocks/fixtures/review";
import KnownHint from "./KnownHint";

const mature = MOCK_REVIEW_CARDS.find((card) => card.known_hint)!;
const calls: { path: string; method: string; body: unknown }[] = [];
const api = { fail: false };

beforeEach(() => {
  calls.length = 0;
  api.fail = false;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input), "http://localhost");
      calls.push({ path: url.pathname, method: init?.method ?? "GET", body: init?.body ? JSON.parse(String(init.body)) : null });
      if (api.fail) return new Response(JSON.stringify({ error: "nope" }), { status: 500 });
      const body = url.pathname.endsWith("/snooze") ? { known_hint_after: 9 } : JSON.parse(String(init?.body));
      return new Response(JSON.stringify(body), { status: 200 });
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("KnownHint", () => {
  it("shows nothing for a card without a hint", () => {
    const { container } = render(<KnownHint card={MOCK_REVIEW_CARDS[0]!} />, { wrapper: createWrapper() });
    expect(container).toBeEmptyDOMElement();
  });

  it("counts the right answers and marks the word as known, status only", async () => {
    render(<KnownHint card={mature} />, { wrapper: createWrapper() });
    expect(screen.getByText("You have answered this one right 6 times.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Mark as known" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Marked as known.");
    expect(calls).toEqual([
      { path: "/api/vocabulary/status", method: "PUT", body: { language: "de", lemma: "anfangen", status: "known" } },
    ]);
  });

  it("hides the hint after Not yet", async () => {
    render(<KnownHint card={mature} />, { wrapper: createWrapper() });
    await userEvent.click(screen.getByRole("button", { name: "Not yet" }));
    await waitFor(() => expect(screen.queryByRole("button", { name: "Mark as known" })).not.toBeInTheDocument());
    expect(calls).toEqual([{ path: `/api/review/cards/${mature.card_id}/known-hint/snooze`, method: "POST", body: null }]);
  });

  it("keeps the hint with a message when saving fails", async () => {
    api.fail = true;
    render(<KnownHint card={mature} />, { wrapper: createWrapper() });
    await userEvent.click(screen.getByRole("button", { name: "Mark as known" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't save that. Try again.");
    expect(screen.getByRole("button", { name: "Mark as known" })).toBeEnabled();
  });
});
