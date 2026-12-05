import { DEFAULT_CARD_LAYOUT, type CardLayout, type CardSection } from "@linguastream/contracts";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { createWrapper } from "@/helpers/tests/providers";
import { moveSection, toggleSection } from "@/lib/review/layout";
import { MOCK_REVIEW_CARDS } from "@/mocks/fixtures/review";
import { CardBack, CardFront } from "./ReviewCardView";

const HAFEN = MOCK_REVIEW_CARDS[0]!;
const ANFANGEN = MOCK_REVIEW_CARDS[1]!;

const hide = (layout: CardLayout, ...sections: CardSection[]) =>
  sections.reduce((next, section) => toggleSection(next, section, false), layout);

const sections = (root: HTMLElement) => [...root.querySelectorAll("[data-section]")].map((el) => el.getAttribute("data-section"));

describe("card layout on the card", () => {
  it("draws today's card by default: badges, translation, note, meanings; no extra example", () => {
    const { container } = render(<CardBack card={ANFANGEN} direction="word" />, { wrapper: createWrapper() });
    expect(sections(container)).toEqual(["grammar", "translation", "note", "meanings"]);
    const hafen = render(<CardBack card={HAFEN} direction="word" />, { wrapper: createWrapper() });
    expect(hafen.getByText("der")).toBeInTheDocument();
    expect(hafen.getByText("pl. Häfen")).toBeInTheDocument();
  });

  it("follows the order and hides what is switched off", () => {
    const layout = hide(moveSection(moveSection(DEFAULT_CARD_LAYOUT, "meanings", 0), "example", 1), "grammar", "translation");
    const { container } = render(<CardBack card={ANFANGEN} direction="word" layout={toggleSection(layout, "example", true)} />, { wrapper: createWrapper() });
    expect(sections(container)).toEqual(["meanings", "example", "note"]);
    expect(screen.getByText("Dictionary example")).toBeInTheDocument();
  });

  it("puts the sentence before the clip, or shows the word when the front would be empty", () => {
    const sentenceFirst = moveSection(DEFAULT_CARD_LAYOUT, "sentence", 0);
    const { container, unmount } = render(<CardFront card={HAFEN} direction="word" layout={sentenceFirst} still />, { wrapper: createWrapper() });
    expect(container.querySelector("[data-section='clip']")).toHaveTextContent("Clip · 0:09");
    expect(container.querySelector("mark")!.compareDocumentPosition(container.querySelector("[data-section='clip']")!)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    unmount();
    render(<CardFront card={HAFEN} direction="word" layout={hide(DEFAULT_CARD_LAYOUT, "clip", "sentence")} still />, { wrapper: createWrapper() });
    expect(screen.getByText("Hafen", { selector: "p" })).toBeInTheDocument();
  });

  it("keeps the meaning direction's front, and lays out its back", () => {
    render(<CardFront card={HAFEN} direction="meaning" layout={hide(DEFAULT_CARD_LAYOUT, "clip", "sentence")} />, { wrapper: createWrapper() });
    expect(screen.getByText("Which word is it?")).toBeInTheDocument();
    const { container } = render(<CardBack card={HAFEN} direction="meaning" layout={hide(DEFAULT_CARD_LAYOUT, "meanings")} />, { wrapper: createWrapper() });
    expect(sections(container)).toEqual(["grammar"]);
  });
});
