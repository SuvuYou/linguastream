import { Controller, Get, Inject } from "@nestjs/common";
import { searchLibraryRoute, type RequestQuery, type SearchPage } from "@linguastream/contracts";
import type { AuthUser } from "../auth/auth-user";
import { CurrentUser } from "../auth/current-user.decorator";
import { ValidQuery } from "../http/valid-input.decorators";
import { SearchService } from "./search.service";

@Controller("library/search")
export class SearchController {
  constructor(@Inject(SearchService) private readonly searches: SearchService) {}

  @Get()
  search(
    @CurrentUser() user: AuthUser,
    @ValidQuery(searchLibraryRoute) query: RequestQuery<typeof searchLibraryRoute>,
  ): Promise<SearchPage> {
    return this.searches.search(user.id, query.q, query.page, query.exact === "1", query.in);
  }
}
