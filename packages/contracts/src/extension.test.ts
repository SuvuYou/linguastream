import { describe, expect, it } from "vitest";
import {
  ExtensionCode,
  ExtensionPong,
  SendEmbedRequest,
  SendEmbedResult,
  createExtensionCodeRoute,
  exchangeExtensionCodeRoute,
} from "./extension.js";

describe("extension sign-in routes", () => {
  it("are POST /api/extension/code and /api/extension/token", () => {
    expect([createExtensionCodeRoute.method, createExtensionCodeRoute.path]).toEqual(["POST", "/api/extension/code"]);
    expect([exchangeExtensionCodeRoute.method, exchangeExtensionCodeRoute.path]).toEqual(["POST", "/api/extension/token"]);
  });

  it("require an ISO expiry on the code", () => {
    expect(ExtensionCode.safeParse({ code: "c", expires_at: "2026-11-26T12:00:00.000Z" }).success).toBe(true);
    expect(ExtensionCode.safeParse({ code: "c", expires_at: "in two minutes" }).success).toBe(false);
  });

  it("caps the code's length", () => {
    const body = exchangeExtensionCodeRoute.body!;
    expect(body.safeParse({ code: "a".repeat(100) }).success).toBe(true);
    expect(body.safeParse({ code: "a".repeat(101) }).success).toBe(false);
    expect(body.safeParse({ code: "" }).success).toBe(false);
  });
});

describe("messages from our page to the extension", () => {
  it("asks to send the embed's video and reads the result", () => {
    expect(SendEmbedRequest.safeParse({ type: "send-embed", youtube_video_id: "4Ja5iJtYOPw" }).success).toBe(true);
    expect(SendEmbedRequest.safeParse({ type: "send-embed", youtube_video_id: "<script>" }).success).toBe(false);
    expect(SendEmbedResult.parse({ state: "sent", video_id: "v1" })).toEqual({ state: "sent", video_id: "v1" });
    expect(SendEmbedResult.safeParse({ state: "idle" }).success).toBe(false);
    expect(ExtensionPong.parse({ installed: true, signed_in: false, version: "0.2.0" }).signed_in).toBe(false);
  });
});
