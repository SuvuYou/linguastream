import { SendState } from "@linguastream/contracts";
import { describe, expect, it } from "vitest";
import { languageName, sendMessage, subtitleCheck } from "./add-video";

describe("add-video helpers", () => {
  it("checks the caption languages for the learning language", () => {
    expect(subtitleCheck(["en", "de"], "de")).toBe("found");
    expect(subtitleCheck(["de-DE"], "de")).toBe("found");
    expect(subtitleCheck(["en"], "de")).toBe("missing");
    expect(subtitleCheck(null, "de")).toBe("unknown");
    expect(languageName("de")).toBe("German");
  });

  it("has a message for every send result; only sent and in-library close the dialog", () => {
    for (const state of SendState.options) expect(sendMessage(state, "de").text).toBeTruthy();
    expect(SendState.options.filter((state) => sendMessage(state, "de").done)).toEqual(["sent", "in-library"]);
    expect(sendMessage("no-captions", "de").text).toContain("German");
  });
});
