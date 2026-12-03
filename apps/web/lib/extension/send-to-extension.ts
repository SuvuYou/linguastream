import { ExtensionPong, SendEmbedResult } from "@linguastream/contracts";

export class ExtensionUnavailableError extends Error {
  constructor() {
    super("The extension isn't installed in this browser");
    this.name = "ExtensionUnavailableError";
  }
}

interface ChromeRuntime {
  sendMessage(extensionId: string, message: unknown, callback: (response: unknown) => void): void;
  lastError?: { message?: string };
}

export function sendToExtension(message: unknown): Promise<unknown> {
  const extensionId = process.env.NEXT_PUBLIC_EXTENSION_ID;
  const runtime = (globalThis as { chrome?: { runtime?: ChromeRuntime } }).chrome?.runtime;

  if (!extensionId || typeof runtime?.sendMessage !== "function") {
    return Promise.reject(new ExtensionUnavailableError());
  }

  return new Promise((resolve, reject) => {
    runtime.sendMessage(extensionId, message, (response) => {
      if (runtime.lastError) reject(new ExtensionUnavailableError());
      else resolve(response);
    });
  });
}

/** Whether the extension is installed here and signed in (D-154): null when it isn't installed, "outdated" when it answers but doesn't know `ping`. */
export async function pingExtension(): Promise<ExtensionPong | "outdated" | null> {
  try {
    const parsed = ExtensionPong.safeParse(await sendToExtension({ type: "ping" }));
    return parsed.success ? parsed.data : "outdated";
  } catch {
    return null;
  }
}

/** Asks the extension to send the track it captured from the embed on this page. */
export async function sendEmbedToExtension(youtubeVideoId: string): Promise<SendEmbedResult> {
  const parsed = SendEmbedResult.safeParse(await sendToExtension({ type: "send-embed", youtube_video_id: youtubeVideoId }));
  return parsed.success ? parsed.data : { state: "failed" };
}
