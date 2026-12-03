import type { SendState } from "@linguastream/contracts";

const names = new Intl.DisplayNames(["en"], { type: "language" });

export function languageName(code: string): string {
  try {
    return names.of(code) ?? code;
  } catch {
    return code;
  }
}

export const matchesLanguage = (code: string, language: string) => code === language || code.startsWith(`${language}-`);

export type SubtitleCheck = "found" | "missing" | "unknown";

export function subtitleCheck(languages: string[] | null, language: string): SubtitleCheck {
  if (languages === null) return "unknown";
  return languages.some((code) => matchesLanguage(code, language)) ? "found" : "missing";
}

/** What the dialog says after asking the extension to send (D-154). `done` closes the dialog. */
export function sendMessage(state: SendState, language: string): { text: string; done: boolean } {
  switch (state) {
    case "sent":
      return { text: "Added. It's being prepared and will appear in your library.", done: true };
    case "in-library":
      return { text: "It's already in your library.", done: true };
    case "no-captions":
      return { text: `No ${languageName(language)} captions came through. Try Paste transcript.`, done: false };
    case "no-player":
      return { text: "The extension couldn't reach the player. Reload the page and try again.", done: false };
    case "blocked":
      return { text: "This video can't be added.", done: false };
    case "not-embeddable":
      return { text: "This video doesn't allow embedding, so it can't be added.", done: false };
    case "update":
      return { text: "Update the LinguaStream extension to add videos.", done: false };
    case "rate-limited":
      return { text: "Too many videos at once. Try again in a minute.", done: false };
    case "signed-out":
      return { text: "Connect the extension to your account first.", done: false };
    case "failed":
      return { text: "Couldn't add it. Try again.", done: false };
  }
}
