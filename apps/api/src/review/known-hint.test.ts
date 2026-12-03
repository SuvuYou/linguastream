import { describe, expect, it } from "vitest";
import { knownHint } from "./known-hint";

const mature = { status: "learning" as const, scheduledDays: 21, knownHintAfter: null };

describe("knownHint", () => {
  it("suggests a learning or unknown word after 4 right answers in a row at an interval of 21 days", () => {
    expect(knownHint(mature, 4)).toEqual({ streak: 4 });
    expect(knownHint({ ...mature, status: "unknown" }, 6)).toEqual({ streak: 6 });
  });

  it("stays quiet below the streak or the interval, and for known or ignored words", () => {
    expect(knownHint(mature, 3)).toBeNull();
    expect(knownHint({ ...mature, scheduledDays: 20 }, 9)).toBeNull();
    expect(knownHint({ ...mature, status: "known" }, 9)).toBeNull();
    expect(knownHint({ ...mature, status: "ignored" }, 9)).toBeNull();
  });

  it("waits for the snoozed streak after Not yet", () => {
    expect(knownHint({ ...mature, knownHintAfter: 8 }, 7)).toBeNull();
    expect(knownHint({ ...mature, knownHintAfter: 8 }, 8)).toEqual({ streak: 8 });
  });
});
