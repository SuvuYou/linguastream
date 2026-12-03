import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { rankLook } from "@/lib/watch/words";
import { Rank } from "./WordPopup";

describe("rank colours", () => {
  it("marks a common word you don't know as worth learning, a known word as known, the rest as rare", () => {
    expect(rankLook(312, "unknown")).toBe("worth");
    expect(rankLook(312, "learning")).toBe("worth");
    expect(rankLook(312, "known")).toBe("known");
    expect(rankLook(9000, "known")).toBe("known");
    expect(rankLook(9000, "unknown")).toBe("rare");
    expect(rankLook(312, "ignored")).toBe("rare");
    expect(rankLook(312, null)).toBe("rare");
  });

  it("shows each look", () => {
    const { rerender } = render(<Rank rank={312} status="unknown" />);
    expect(screen.getByText("#312")).toHaveClass("text-accent-text");
    expect(screen.getByTitle("Worth learning: common, not known yet")).toBeInTheDocument();
    rerender(<Rank rank={312} status="known" />);
    expect(screen.getByText("#312")).toHaveClass("text-known-text");
    rerender(<Rank rank={9000} status="unknown" />);
    expect(screen.getByText("#9000")).toHaveClass("text-text-3");
  });
});
