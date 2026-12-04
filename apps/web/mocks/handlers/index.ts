import type { RequestHandler } from "msw";
import { parseMockSetting } from "../config";
import { definitionHandlers } from "./definition";
import { extensionHandlers } from "./extension";
import { grammarHandlers } from "./grammar";
import { libraryHandlers } from "./library";
import { listsHandlers } from "./lists";
import { placementHandlers } from "./placement";
import { preferencesHandlers } from "./preferences";
import { processingHandlers } from "./processing";
import { usageHandlers } from "./usage";
import { userHandlers } from "./user";
import { watchHandlers } from "./watch";
import { reviewHandlers } from "./review";
import { savedLinesHandlers } from "./saved-lines";
import { searchHandlers } from "./search";
import { vocabularyHandlers } from "./vocabulary";
import { wordsHandlers } from "./words";

export const handlerGroups: Record<string, RequestHandler[]> = {
  user: userHandlers,
  usage: usageHandlers,
  definition: definitionHandlers,
  extension: extensionHandlers,
  watch: watchHandlers,
  grammar: grammarHandlers,
  preferences: preferencesHandlers,
  processing: processingHandlers,
  library: libraryHandlers,
  words: wordsHandlers,
  review: reviewHandlers,
  vocabulary: vocabularyHandlers,
  lists: listsHandlers,
  placement: placementHandlers,
  search: searchHandlers,
  "saved-lines": savedLinesHandlers,
};

export function selectHandlers(setting: string | undefined): RequestHandler[] {
  const selected = parseMockSetting(setting);
  if (selected === "all") return Object.values(handlerGroups).flat();

  return [...selected].flatMap((name) => {
    const group = handlerGroups[name];
    if (!group)
      console.warn(
        `[mocks] Unknown handler group "${name}" in NEXT_PUBLIC_API_MOCKS`,
      );
    return group ?? [];
  });
}
