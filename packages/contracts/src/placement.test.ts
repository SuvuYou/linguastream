import { describe, expect, it } from "vitest";
import { PLACEMENT_BANDS, PlacementBands, getPlacementRoute, setPlacementRoute } from "./placement.js";

describe("placement contracts", () => {
  it("serves GET and PUT /api/placement", () => {
    expect(getPlacementRoute).toMatchObject({ method: "GET", path: "/api/placement" });
    expect(setPlacementRoute).toMatchObject({ method: "PUT", path: "/api/placement" });
  });

  it("accepts 0 and every band edge as a rank", () => {
    for (const rank of [0, ...PLACEMENT_BANDS]) {
      expect(setPlacementRoute.body!.safeParse({ rank }).success).toBe(true);
    }
  });

  it("rejects other ranks and unknown keys", () => {
    for (const rank of [1, 500, 8001, -100, "1000"]) {
      expect(setPlacementRoute.body!.safeParse({ rank }).success).toBe(false);
    }
    expect(setPlacementRoute.body!.safeParse({ rank: 100, language: "de" }).success).toBe(false);
  });

  it("parses the bands response", () => {
    const bands = {
      language: "de",
      current_rank: null,
      bands: [{ from_rank: 1, to_rank: 100, coverage: 0.52, sample: ["und", "haben"] }],
      preview: [
        { text: "Heute", rank: 120 },
        { text: "Hamburg", rank: null },
      ],
    };
    expect(PlacementBands.parse(bands)).toEqual(bands);
    expect(PlacementBands.safeParse({ ...bands, bands: [{ ...bands.bands[0], coverage: 1.2 }] }).success).toBe(false);
    expect(PlacementBands.safeParse({ ...bands, preview: [{ text: "und", rank: 0 }] }).success).toBe(false);
  });
});
