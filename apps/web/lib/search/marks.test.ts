import { describe, expect, it } from "vitest";
import { markedPieces } from "./marks";

describe("markedPieces", () => {
  it("splits a line into marked and plain pieces", () => {
    expect(markedPieces("Ich hatte keine Ahnung.", [{ start: 16, end: 22 }, { start: 10, end: 15 }])).toEqual([
      { text: "Ich hatte ", marked: false },
      { text: "keine", marked: true },
      { text: " ", marked: false },
      { text: "Ahnung", marked: true },
      { text: ".", marked: false },
    ]);
  });

  it("skips overlapping or out-of-range marks and keeps a line without marks whole", () => {
    expect(markedPieces("Hafen", [{ start: 0, end: 5 }, { start: 2, end: 4 }, { start: 3, end: 9 }])).toEqual([
      { text: "Hafen", marked: true },
    ]);
    expect(markedPieces("Hafen", [])).toEqual([{ text: "Hafen", marked: false }]);
  });
});
