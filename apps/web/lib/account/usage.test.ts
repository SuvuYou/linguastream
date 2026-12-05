import { describe, expect, it } from "vitest";
import { featureRows, resetDate } from "./usage";

describe("usage labels", () => {
  it("names each feature and keeps the API's order", () => {
    expect(
      featureRows([
        { feature: "videos", today: 1, month: 3 },
        { feature: "ai_meaning", today: 0, month: 40 },
      ]),
    ).toEqual([
      { feature: "videos", today: 1, month: 3, label: "Videos added" },
      { feature: "ai_meaning", today: 0, month: 40, label: "Meaning picks (AI)" },
    ]);
  });

  it("writes the reset date as day and month, whatever the local time zone", () => {
    expect(resetDate("2027-01-01")).toBe("1 January");
    expect(resetDate("2026-12-01")).toBe("1 December");
  });
});
