import { Controller, Delete, Get, HttpCode, Inject, NotFoundException, Post } from "@nestjs/common";
import {
  deleteSavedLineRoute,
  listSavedLinesRoute,
  saveLineRoute,
  type ApiError,
  type RequestParams,
  type SavedLine,
  type SavedLineDeleted,
  type SavedLines,
} from "@linguastream/contracts";
import type { AuthUser } from "../auth/auth-user";
import { CurrentUser } from "../auth/current-user.decorator";
import { ValidParams } from "../http/valid-input.decorators";
import { SavedLinesRepository } from "./saved-lines.repository";

@Controller()
export class SavedLinesController {
  constructor(@Inject(SavedLinesRepository) private readonly lines: SavedLinesRepository) {}

  @Get("videos/:videoId/saved-lines")
  async list(
    @CurrentUser() user: AuthUser,
    @ValidParams(listSavedLinesRoute) params: RequestParams<typeof listSavedLinesRoute>,
  ): Promise<SavedLines> {
    return { lines: await this.lines.list(user.id, params.videoId) };
  }

  @Post("videos/:videoId/lines/:index/save")
  @HttpCode(200)
  async save(
    @CurrentUser() user: AuthUser,
    @ValidParams(saveLineRoute) params: RequestParams<typeof saveLineRoute>,
  ): Promise<SavedLine> {
    const saved = await this.lines.save(user.id, params.videoId, params.index);
    if (!saved) throw new NotFoundException({ error: "Line not found" } satisfies ApiError);
    return saved;
  }

  @Delete("saved-lines/:savedLineId")
  async remove(
    @CurrentUser() user: AuthUser,
    @ValidParams(deleteSavedLineRoute) params: RequestParams<typeof deleteSavedLineRoute>,
  ): Promise<SavedLineDeleted> {
    if (!(await this.lines.delete(user.id, params.savedLineId)))
      throw new NotFoundException({ error: "Saved line not found" } satisfies ApiError);
    return { saved_line_id: params.savedLineId };
  }
}
