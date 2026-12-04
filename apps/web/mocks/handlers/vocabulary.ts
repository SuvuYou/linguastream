import {
  ANKI_EXPORT_FILENAME,
  bulkWordsRoute,
  exportWordsRoute,
  deleteConnectionRoute,
  deleteVocabularyWordRoute,
  getVocabularyWordRoute,
  getWordConnectionsRoute,
  listVocabularyRoute,
  updateVocabularyWordRoute,
  type UpdateVocabularyWord,
} from "@linguastream/contracts";
import { mockDeleteConnection, mockUpdateVocabularyWord, mockVocabularyWord, mockWordConnections } from "../fixtures/vocabulary";
import { HttpResponse, http } from "msw";
import { mockAnkiExport, mockBulkWords, mockDeleteNotebookWord, mockNotebook } from "../fixtures/notebook";
import { mockRoute } from "../mockRoute";

export const vocabularyHandlers = [
  mockRoute(bulkWordsRoute, ({ body }) => {
    const { word_ids, action } = bulkWordsRoute.body!.parse(body);
    return mockBulkWords(word_ids, action);
  }),
  http.post(exportWordsRoute.path, async ({ request }) => {
    const body = exportWordsRoute.body!.safeParse(await request.json().catch(() => undefined));
    if (!body.success) return HttpResponse.json({ error: "Invalid request body" }, { status: 400 });
    return new HttpResponse(mockAnkiExport(body.data.word_ids), {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": `attachment; filename="${ANKI_EXPORT_FILENAME}"`,
      },
    });
  }),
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
