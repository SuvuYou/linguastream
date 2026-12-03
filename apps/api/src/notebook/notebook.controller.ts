import { Controller, Get, Inject } from "@nestjs/common";
import { listVocabularyRoute, type NotebookPage, type RequestQuery } from "@linguastream/contracts";
import type { AuthUser } from "../auth/auth-user";
import { CurrentUser } from "../auth/current-user.decorator";
import { ValidQuery } from "../http/valid-input.decorators";
import { NotebookService } from "./notebook.service";

@Controller("vocabulary/words")
export class NotebookController {
  constructor(@Inject(NotebookService) private readonly notebook: NotebookService) {}

  @Get()
  list(
    @CurrentUser() user: AuthUser,
    @ValidQuery(listVocabularyRoute) query: RequestQuery<typeof listVocabularyRoute>,
  ): Promise<NotebookPage> {
    return this.notebook.list(user.id, query);
  }
}
