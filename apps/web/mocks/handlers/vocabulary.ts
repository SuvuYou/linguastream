import {
  getVocabularyWordRoute,
  updateVocabularyWordRoute,
  type UpdateVocabularyWord,
} from "@linguastream/contracts";
import { mockUpdateVocabularyWord, mockVocabularyWord } from "../fixtures/vocabulary";
import { mockRoute } from "../mockRoute";

export const vocabularyHandlers = [
  mockRoute(getVocabularyWordRoute, ({ params }) => mockVocabularyWord(params.wordId!)),
  mockRoute(updateVocabularyWordRoute, ({ params, body }) =>
    mockUpdateVocabularyWord(params.wordId!, body as UpdateVocabularyWord),
  ),
];
