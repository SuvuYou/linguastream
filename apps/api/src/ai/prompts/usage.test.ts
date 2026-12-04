import { describe, expect, it } from "vitest";
import { parseUsage, usageInstruction, usageMessage, USAGE_NOTE_MAX } from "./usage";

describe("usage prompt", () => {
  it("asks for one sentence in the learner's language, or null", () => {
    const text = usageInstruction("de", "uk");
    expect(text).toContain("learner of German");
    expect(text).toContain("one short Ukrainian sentence");
    expect(text).toContain('{"note": null}');
    expect(JSON.parse(usageMessage({ word: "Bock", pos: "noun", gloss: "desire", example: null }))).toEqual({
      word: "Bock",
      pos: "noun",
      gloss: "desire",
      example: null,
    });
  });

  it("reads a note, a null, or rejects anything else", () => {
    expect(parseUsage('{"note": " Casual; common in speech. "}')).toEqual({ note: "Casual; common in speech." });
    expect(parseUsage('```json\n{"note": null}\n```')).toEqual({ note: null });
    expect(parseUsage('{"note": ""}')).toEqual({ note: null });
    expect(parseUsage(`{"note": "${"x".repeat(USAGE_NOTE_MAX + 1)}"}`)).toBeNull();
    expect(parseUsage('{"tip": "x"}')).toBeNull();
    expect(parseUsage("not json")).toBeNull();
  });
});
