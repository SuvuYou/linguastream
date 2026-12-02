import { describe, expect, it } from "vitest";
import type { PlacementBand } from "@linguastream/contracts";
import {
  coverageAt,
  formatCount,
  formatRange,
  isUnknownAt,
  rowState,
} from "./placement";

const band = (from_rank: number, to_rank: number, coverage = 0): PlacementBand => ({
  from_rank,
  to_rank,
  coverage,
  sample: [],
});

describe("onboarding placement helpers", () => {
  it("marks rows below the choice known, the choice chosen and the rest above", () => {
    expect(rowState(band(1, 100), 300)).toBe("known");
    expect(rowState(band(101, 300), 300)).toBe("chosen");
    expect(rowState(band(301, 600), 300)).toBe("above");
    expect(rowState(band(1, 100), 0)).toBe("above");
  });

  it("colours preview words above the choice, never unranked ones", () => {
    expect(isUnknownAt({ text: "Ahnung", rank: 1600 }, 1000)).toBe(true);
    expect(isUnknownAt({ text: "ich", rank: 4 }, 1000)).toBe(false);
    expect(isUnknownAt({ text: "ich", rank: 4 }, 0)).toBe(true);
    expect(isUnknownAt({ text: "Hamburg", rank: null }, 0)).toBe(false);
  });

  it("reads the coverage of the chosen band, 0 for beginner", () => {
    const bands = [band(1, 100, 0.48), band(101, 300, 0.58)];
    expect(coverageAt(bands, 300)).toBe(0.58);
    expect(coverageAt(bands, 0)).toBe(0);
  });

  it("formats counts and ranges with narrow spaces", () => {
    expect(formatCount(950)).toBe("950");
    expect(formatCount(1000)).toBe("1 000");
    expect(formatCount(12345)).toBe("12 345");
    expect(formatRange(band(1, 100))).toBe("Top 100");
    expect(formatRange(band(1001, 2000))).toBe("1 001 – 2 000");
  });
});
