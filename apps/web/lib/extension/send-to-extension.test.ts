import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { pingExtension, sendEmbedToExtension } from "./send-to-extension";

let reply: unknown;
let failing = false;

beforeEach(() => {
  failing = false;
  vi.stubEnv("NEXT_PUBLIC_EXTENSION_ID", "ext-id");
  vi.stubGlobal("chrome", {
    runtime: {
      get lastError() {
        return failing ? { message: "no extension" } : undefined;
      },
      sendMessage: (_id: string, _message: unknown, callback: (response: unknown) => void) => callback(reply),
    },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("page messages to the extension", () => {
  it("pings: installed and signed in, outdated when an old extension answers, null without one", async () => {
    reply = { installed: true, signed_in: true, version: "0.2.0" };
    await expect(pingExtension()).resolves.toEqual(reply);
    reply = { ok: false, error: "unknown message" };
    await expect(pingExtension()).resolves.toBe("outdated");
    failing = true;
    await expect(pingExtension()).resolves.toBeNull();
  });

  it("asks to send the embed's video and treats a strange answer as failed", async () => {
    reply = { state: "sent", video_id: "v1" };
    await expect(sendEmbedToExtension("4Ja5iJtYOPw")).resolves.toEqual(reply);
    reply = { ok: false, error: "origin not allowed" };
    await expect(sendEmbedToExtension("4Ja5iJtYOPw")).resolves.toEqual({ state: "failed" });
  });
});
