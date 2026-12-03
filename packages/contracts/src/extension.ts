import { z } from "zod";
import { defineRoute } from "./route.js";

export const ExtensionCode = z.object({
  code: z.string(),
  expires_at: z.iso.datetime(),
});

export type ExtensionCode = z.infer<typeof ExtensionCode>;

export const ExtensionToken = z.object({
  custom_token: z.string(),
});

export type ExtensionToken = z.infer<typeof ExtensionToken>;

export const createExtensionCodeRoute = defineRoute({
  method: "POST",
  path: "/api/extension/code",
  response: ExtensionCode,
});

export const exchangeExtensionCodeRoute = defineRoute({
  method: "POST",
  path: "/api/extension/token",
  body: z.object({ code: z.string().min(1).max(100) }),
  response: ExtensionToken,
});

/** Messages our web page sends the extension (`chrome.runtime.sendMessage` from our origin only). */
export const ExtensionPing = z.object({ type: z.literal("ping") });

export const ExtensionPong = z.object({
  installed: z.literal(true),
  signed_in: z.boolean(),
  version: z.string(),
});

export type ExtensionPong = z.infer<typeof ExtensionPong>;

export const SendEmbedRequest = z.object({
  type: z.literal("send-embed"),
  youtube_video_id: z.string().regex(/^[A-Za-z0-9_-]{11}$/),
});

export type SendEmbedRequest = z.infer<typeof SendEmbedRequest>;

export const SendState = z.enum([
  "sent",
  "in-library",
  "no-captions",
  "no-player",
  "blocked",
  "not-embeddable",
  "update",
  "rate-limited",
  "signed-out",
  "failed",
]);

export type SendState = z.infer<typeof SendState>;

export const SendEmbedResult = z.object({
  state: SendState,
  video_id: z.string().optional(),
});

export type SendEmbedResult = z.infer<typeof SendEmbedResult>;
