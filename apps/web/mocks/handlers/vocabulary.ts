import {
  deleteConnectionRoute,
  getVocabularyWordRoute,
  getWordPlacesRoute,
  updateVocabularyWordRoute,
  type UpdateVocabularyWord,
} from "@linguastream/contracts";
import { mockDeleteConnection, mockUpdateVocabularyWord, mockVocabularyWord, mockWordPlaces } from "../fixtures/vocabulary";
import { mockRoute } from "../mockRoute";

export const vocabularyHandlers = [
  mockRoute(getVocabularyWordRoute, ({ params }) => mockVocabularyWord(params.wordId!)),
  mockRoute(updateVocabularyWordRoute, ({ params, body }) =>
    mockUpdateVocabularyWord(params.wordId!, body as UpdateVocabularyWord),
  ),
  mockRoute(getWordPlacesRoute, ({ params, url }) =>
    mockWordPlaces(params.wordId!, Number(url.searchParams.get("page") ?? 0)),
  ),
  mockRoute(deleteConnectionRoute, ({ params }) => mockDeleteConnection(params.wordId!, params.connectionId!)),
];
