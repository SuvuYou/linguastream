import { createListRoute, deleteListRoute, listListsRoute, updateListRoute, type WordList } from "@linguastream/contracts";
import { HttpResponse, http } from "msw";
import { MockListError, mockCreateList, mockDeleteList, mockLists, mockUpdateList } from "../fixtures/lists";
import { mockRoute } from "../mockRoute";

function respond(run: () => WordList | undefined) {
  try {
    const list = run();
    return list ? HttpResponse.json(list) : HttpResponse.json({ error: "List not found" }, { status: 404 });
  } catch (error) {
    if (error instanceof MockListError) return HttpResponse.json({ error: error.message }, { status: error.status });
    throw error;
  }
}

export const listsHandlers = [
  mockRoute(listListsRoute, () => mockLists()),
  http.post(createListRoute.path, async ({ request }) => {
    const body = createListRoute.body!.safeParse(await request.json().catch(() => undefined));
    if (!body.success) return HttpResponse.json({ error: "Invalid request body" }, { status: 400 });
    return respond(() => mockCreateList(body.data));
  }),
  http.patch(updateListRoute.path, async ({ request, params }) => {
    const body = updateListRoute.body!.safeParse(await request.json().catch(() => undefined));
    if (!body.success) return HttpResponse.json({ error: "Invalid request body" }, { status: 400 });
    return respond(() => mockUpdateList(String(params.listId), body.data));
  }),
  mockRoute(deleteListRoute, ({ params }) => mockDeleteList(params.listId!)),
];
