import type { PlacementBands } from "@linguastream/contracts";
import { render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createWrapper } from "@/helpers/tests/providers";
import { mockPlacementBands } from "@/mocks/fixtures/placement";
import { mockUser } from "@/mocks/fixtures/user";
import LevelStep from "./LevelStep";

const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const api: { bands: PlacementBands; bandsStatus: number; saveStatus: number; saved: unknown[] } = {
  bands: mockPlacementBands,
  bandsStatus: 200,
  saveStatus: 200,
  saved: [],
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

beforeEach(() => {
  router.push.mockClear();
  router.refresh.mockClear();
  Object.assign(api, { bands: mockPlacementBands, bandsStatus: 200, saveStatus: 200, saved: [] });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const path = String(input);
      if (path === "/api/user") return json({ ...mockUser, native_language: "en" });
      if (init?.method === "PUT") {
        const body = JSON.parse(String(init.body));
        api.saved.push(body);
        return api.saveStatus === 200
          ? json({ rank: body.rank, known_from_placement: body.rank })
          : json({ error: "No" }, api.saveStatus);
      }
      return api.bandsStatus === 200 ? json(api.bands) : json({ error: "No" }, api.bandsStatus);
    }),
  );
});

afterEach(() => vi.unstubAllGlobals());

const preview = () => screen.getByRole("region", { name: "Preview" });
const newWords = () =>
  within(preview())
    .queryAllByText("(new)")
    .map((marker) => marker.parentElement!.firstChild!.textContent);

describe("LevelStep", () => {
  it("shows the bands and the steps, and waits for a choice", async () => {
    render(<LevelStep next={null} />, { wrapper: createWrapper() });

    const group = await screen.findByRole("radiogroup", { name: "Your level" });
    expect(within(group).getAllByRole("radio")).toHaveLength(8);
    expect(within(group).getByRole("radio", { name: /Top 100: und, nicht/ })).toBeInTheDocument();
    expect(await screen.findByText("Languages: German → English")).toBeInTheDocument();
    expect(screen.getByText("Pick a row to see how much you would understand.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
    expect(newWords()).toEqual([]);
  });

  it("colours the preview and shows the coverage for the chosen band", async () => {
    render(<LevelStep next={null} />, { wrapper: createWrapper() });

    await userEvent.click(await screen.findByRole("radio", { name: /601 – 1 000/ }));

    expect(screen.getByText(/^1\s000 words$/)).toBeInTheDocument();
    expect(screen.getByRole("meter")).toHaveAttribute("aria-valuenow", "68");
    expect(newWords()).toEqual(["frühstückt.", "Ehrlich", "Ahnung,", "unbedingt"]);
    expect(screen.getByText("Hamburg", { exact: false })).not.toHaveTextContent("(new)");
  });

  it("treats a beginner as knowing nothing yet", async () => {
    render(<LevelStep next={null} />, { wrapper: createWrapper() });

    await userEvent.click(await screen.findByRole("radio", { name: /Just starting/ }));

    expect(screen.getByText(/Every word starts as new/)).toBeInTheDocument();
    expect(newWords()).not.toContain("Hamburg");
    expect(newWords()).toContain("ich");
  });

  it("moves between bands with the arrow keys", async () => {
    render(<LevelStep next={null} />, { wrapper: createWrapper() });

    const first = await screen.findByRole("radio", { name: /Just starting/ });
    await userEvent.click(first);
    await userEvent.keyboard("{ArrowDown>}");

    await waitFor(() => expect(screen.getByRole("radio", { name: /Top 100/ })).toHaveFocus());
    expect(screen.getByRole("radio", { name: /Top 100/ })).toHaveAttribute("aria-checked", "true");
    await userEvent.keyboard("{/ArrowDown}");
  });

  it("preselects the current level, saves and goes to the library", async () => {
    api.bands = { ...mockPlacementBands, current_rank: 2000 };
    render(<LevelStep next={null} />, { wrapper: createWrapper() });

    expect(await screen.findByRole("radio", { name: /1 001 – 2 000/ })).toHaveAttribute("aria-checked", "true");
    await userEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(api.saved).toEqual([{ rank: 2000 }]);
    expect(router.push).toHaveBeenCalledWith("/dashboard/personal");
    expect(router.refresh).toHaveBeenCalled();
  });

  it("returns to where it was opened from", async () => {
    render(<LevelStep next="/account" />, { wrapper: createWrapper() });

    await userEvent.click(await screen.findByRole("radio", { name: /Top 100/ }));
    expect(screen.queryByRole("list", { name: "Steps" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back" })).toHaveAttribute("href", "/onboarding?next=%2Faccount");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(router.push).toHaveBeenCalledWith("/account");
  });

  it("keeps the choice and explains a failed save", async () => {
    api.saveStatus = 500;
    render(<LevelStep next={null} />, { wrapper: createWrapper() });

    await userEvent.click(await screen.findByRole("radio", { name: /Top 100/ }));
    await userEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't save your level");
    expect(screen.getByRole("radio", { name: /Top 100/ })).toHaveAttribute("aria-checked", "true");
    expect(router.push).not.toHaveBeenCalled();
  });

  it("offers a retry when the bands don't load", async () => {
    api.bandsStatus = 500;
    render(<LevelStep next={null} />, { wrapper: createWrapper() });

    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't load the word lists");
    api.bandsStatus = 200;
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("radiogroup", { name: "Your level" })).toBeInTheDocument();
  });
});
