import {
  getWordPackRoute,
  getWordUsesRoute,
  lookupWordRoute,
  saveWordRoute,
  getWordSenseRoute,
  setWordSenseRoute,
  type SetWordSense,
  setWordStatusRoute,
  type SetWordStatus,
  getWordEtymologyRoute,
  getWordRelationsRoute,
  getWordUsageRoute,
  getSavedWordsRoute,
} from "@linguastream/contracts";
import { mockVideos } from "../fixtures/watch";
import {
  mockSaveWord,
  mockSavedWords,
  mockSetWordSense,
  mockWordLookup,
  mockWordEtymology,
  mockWordPack,
  mockWordRelations,
  mockWordUsage,
  mockWordSense,
  mockWordUses,
  setMockWordStatus,
} from "../fixtures/words";
import { mockRoute } from "../mockRoute";

export const wordsHandlers = [
  mockRoute(getWordPackRoute, ({ params }) => {
    const entry = mockVideos[params.videoId!];
    return entry && mockWordPack(entry.video.id, entry.lines);
  }),
  mockRoute(getWordUsesRoute, ({ params }) => {
    const entry = mockVideos[params.videoId!];
    return entry && mockWordUses(entry.lines, params.lemma!);
  }),
  mockRoute(lookupWordRoute, ({ params }) => {
    const line = mockVideos[params.videoId!]?.lines.find((l) => l.index === Number(params.index));
    return line && mockWordLookup(params.videoId!, line, Number(params.i));
  }),
  mockRoute(saveWordRoute, ({ params }) => {
    const line = mockVideos[params.videoId!]?.lines.find((l) => l.index === Number(params.index));
    return line && mockSaveWord(params.videoId!, line, Number(params.i));
  }),
  mockRoute(getWordSenseRoute, ({ params }) => {
    const line = mockVideos[params.videoId!]?.lines.find((l) => l.index === Number(params.index));
    return line && mockWordSense(line, Number(params.i));
  }),
  mockRoute(setWordSenseRoute, ({ params, body }) => {
    const line = mockVideos[params.videoId!]?.lines.find((l) => l.index === Number(params.index));
    return line && mockSetWordSense(line, Number(params.i), body as SetWordSense);
  }),
  mockRoute(getSavedWordsRoute, ({ params }) => {
    const entry = mockVideos[params.videoId!];
    return entry && mockSavedWords(entry.video.id, entry.lines);
  }),
  mockRoute(getWordRelationsRoute, ({ params }) => mockWordRelations(decodeURIComponent(params.lemma!))),
  mockRoute(getWordEtymologyRoute, ({ params }) => mockWordEtymology(decodeURIComponent(params.lemma!))),
  mockRoute(getWordUsageRoute, ({ url }) => {
    const query = getWordUsageRoute.query!.safeParse(Object.fromEntries(url.searchParams));
    return query.success ? mockWordUsage(query.data) : undefined;
  }),
  mockRoute(setWordStatusRoute, ({ body }) => {
    const change = body as SetWordStatus;
    setMockWordStatus(change.lemma, change.status);
    return change;
  }),
];
