import { searchLibraryRoute } from "@linguastream/contracts";
import { mockSearch } from "../fixtures/search";
import { mockRoute } from "../mockRoute";

export const searchHandlers = [
  mockRoute(searchLibraryRoute, ({ url }) => {
    const query = searchLibraryRoute.query!.safeParse(Object.fromEntries(url.searchParams));
    if (!query.success) return undefined;
    return mockSearch(query.data.q, query.data.page, query.data.exact === "1", query.data.in);
  }),
];
