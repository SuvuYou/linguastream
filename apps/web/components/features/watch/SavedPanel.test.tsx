import type { SavedVideoWord } from "@linguastream/contracts";
import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createWrapper } from "@/helpers/tests/providers";
import SavedPanel from "./SavedPanel";

const VIDEO = "0190f3c2-7d1a-7c00-8a00-000000000001";
const word = (lemma: string, start_ms: number, sentence: string, extra: Partial<SavedVideoWord> = {}): SavedVideoWord => ({
  word_id: crypto.randomUUID(),
  lemma,
  own_translation: null,
  meaning_gloss: null,
  start_ms,
  sentence,
  marks: [{ start: sentence.indexOf(lemma), end: sentence.indexOf(lemma) + lemma.length }],
  ...extra,
});

let words: SavedVideoWord[] = [];

beforeEach(() => {
  window.localStorage.clear();
  words = [
    word("unbedingt", 17_000, "Man sollte es unbedingt warm essen.", { own_translation: "absolutely" }),
    word("Wecker", 31_000, "Also stellt euch lieber einen Wecker.", { meaning_gloss: "alarm clock" }),
    word("Hafen", 40_000, "Wir fangen am Hafen an."),
  ];
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify({ words }), { status: 200 })),
  );
});

afterEach(() => vi.unstubAllGlobals());

function renderPanel(onSeek = vi.fn()) {
  render(
    <SavedPanel tabs={<span />} videoId={VIDEO} language="de" translations={new Map([["Hafen", "harbour"]])} onSeek={onSeek} />,
    { wrapper: createWrapper() },
  );
  return onSeek;
}

describe("SavedPanel", () => {
  it("lists the saved words with their moment, sentence and translation", async () => {
    const onSeek = renderPanel();
    expect(await screen.findByText("3 words saved from this video")).toBeInTheDocument();
    const rows = screen.getAllByRole("listitem");
    expect(rows.map((row) => row.textContent)).toEqual([
      "unbedingtabsolutely0:17Man sollte es unbedingt warm essen.",
      "Weckeralarm clock0:31Also stellt euch lieber einen Wecker.",
      "Hafenharbour0:40Wir fangen am Hafen an.",
    ]);
    expect(within(rows[0]!).getByText("unbedingt", { selector: "b.font-semibold.text-foreground" })).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining(`/api/videos/${VIDEO}/saved-words`), expect.anything());
    await userEvent.setup().click(within(rows[1]!).getByRole("button", { name: "Play this moment, 0:31" }));
    expect(onSeek).toHaveBeenCalledWith(31_000);
    expect(screen.getByRole("link", { name: "Go to Vocabulary" })).toHaveAttribute("href", "/dashboard/vocabulary");
  });

  it("hides translations by default and remembers the choice", async () => {
    const user = userEvent.setup();
    renderPanel();
    const toggle = await screen.findByRole("button", { name: "Translations hidden" });
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("absolutely")).toHaveAttribute("data-hidden", "true");
    await user.click(toggle);
    expect(screen.getByRole("button", { name: "Translations shown" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByText("absolutely")).not.toHaveAttribute("data-hidden");
    expect(window.localStorage.getItem("saved-translations")).toBe("shown");
  });

  it("shows a hint when nothing is saved yet", async () => {
    words = [];
    renderPanel();
    expect(await screen.findByText(/No words saved from this video yet/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Translations/ })).toBeNull();
  });
});
