import { Controller, Delete, Get, Inject, Patch, Post } from "@nestjs/common";
import {
  createListRoute,
  deleteListRoute,
  updateListRoute,
  type RequestBody,
  type RequestParams,
  type WordList,
  type WordLists,
} from "@linguastream/contracts";
import type { AuthUser } from "../auth/auth-user";
import { CurrentUser } from "../auth/current-user.decorator";
import { ValidBody, ValidParams } from "../http/valid-input.decorators";
import { ListsService } from "./lists.service";

@Controller("lists")
export class ListsController {
  constructor(@Inject(ListsService) private readonly lists: ListsService) {}

  @Get()
  async all(@CurrentUser() user: AuthUser): Promise<WordLists> {
    return { lists: await this.lists.all(user.id) };
  }

  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @ValidBody(createListRoute) body: RequestBody<typeof createListRoute>,
  ): Promise<WordList> {
    return this.lists.create(user.id, body);
  }

  @Patch(":listId")
  update(
    @CurrentUser() user: AuthUser,
    @ValidParams(updateListRoute) params: RequestParams<typeof updateListRoute>,
    @ValidBody(updateListRoute) body: RequestBody<typeof updateListRoute>,
  ): Promise<WordList> {
    return this.lists.update(user.id, params.listId, body);
  }

  @Delete(":listId")
  delete(
    @CurrentUser() user: AuthUser,
    @ValidParams(deleteListRoute) params: RequestParams<typeof deleteListRoute>,
  ): Promise<{ list_id: string }> {
    return this.lists.delete(user.id, params.listId);
  }
}
