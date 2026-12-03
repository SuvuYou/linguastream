import { describe, expect, it } from "vitest";
import { SavedLine, deleteSavedLineRoute, listSavedLinesRoute, saveLineRoute } from "./saved-lines.js";

const VIDEO = "0195f2c8-7d2e-7b3a-9c1d-2e3f4a5b6c7d";

describe("saved lines contracts", () => {
  it("defines the three routes", () => {
    expect([listSavedLinesRoute.method, listSavedLinesRoute.path]).toEqual(["GET", "/api/videos/:videoId/saved-lines"]);
    expect([saveLineRoute.method, saveLineRoute.path]).toEqual(["POST", "/api/videos/:videoId/lines/:index/save"]);
    expect([deleteSavedLineRoute.method, deleteSavedLineRoute.path]).toEqual(["DELETE", "/api/saved-lines/:savedLineId"]);
  });

  it("coerces the line index and rejects bad ids", () => {
    expect(saveLineRoute.params!.parse({ videoId: VIDEO, index: "4" })).toEqual({ videoId: VIDEO, index: 4 });
    expect(saveLineRoute.params!.safeParse({ videoId: VIDEO, index: "-1" }).success).toBe(false);
    expect(deleteSavedLineRoute.params!.safeParse({ savedLineId: "x" }).success).toBe(false);
  });

  it("parses a saved line with or without a translation and line", () => {
    const line = {
      id: VIDEO,
      video_id: VIDEO,
      line_id: null,
      start_ms: 1200,
      end_ms: 3400,
      text: "Das sollte man unbedingt probieren.",
      translation: null,
      created_at: "2026-12-03T20:00:00.000Z",
    };
    expect(SavedLine.parse(line)).toEqual(line);
    expect(SavedLine.safeParse({ ...line, start_ms: -1 }).success).toBe(false);
  });
});
