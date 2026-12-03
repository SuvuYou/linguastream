import {
  deleteConnectionRoute,
  deleteVocabularyWordRoute,
  getVocabularyWordRoute,
  getWordConnectionsRoute,
  listVocabularyRoute,
  updateVocabularyWordRoute,
  type UpdateVocabularyWord,
} from "@linguastream/contracts";
import { mockDeleteConnection, mockUpdateVocabularyWord, mockVocabularyWord, mockWordConnections } from "../fixtures/vocabulary";
import { mockDeleteNotebookWord, mockNotebook } from "../fixtures/notebook";
import { mockRoute } from "../mockRoute";

export const vocabularyHandlers = [
  mockRoute(deleteVocabularyWordRoute, ({ params }) => mockDeleteNotebookWord(params.wordId!)),
  mockRoute(listVocabularyRoute, ({ url }) => {
    const query = listVocabularyRoute.query!.safeParse(Object.fromEntries(url.searchParams));
    return query.success ? mockNotebook(query.data) : undefined;
  }),
  mockRoute(getVocabularyWordRoute, ({ params }) => mockVocabularyWord(params.wordId!)),
  mockRoute(updateVocabularyWordRoute, ({ params, body }) =>
    mockUpdateVocabularyWord(params.wordId!, body as UpdateVocabularyWord),
  ),
  mockRoute(getWordConnectionsRoute, ({ params, url }) =>
    mockWordConnections(params.wordId!, Number(url.searchParams.get("page") ?? 0)),
  ),
  mockRoute(deleteConnectionRoute, ({ params }) => mockDeleteConnection(params.wordId!, params.connectionId!)),
];
