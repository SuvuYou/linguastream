import { Controller, HttpCode, Inject, Post, Res } from "@nestjs/common";
import {
  ANKI_EXPORT_FILENAME,
  bulkWordsRoute,
  exportWordsRoute,
  type BulkWordsResult,
  type RequestBody,
} from "@linguastream/contracts";
import type { Response } from "express";
import type { AuthUser } from "../auth/auth-user";
import { CurrentUser } from "../auth/current-user.decorator";
import { ValidBody } from "../http/valid-input.decorators";
import { BulkService } from "./bulk.service";

@Controller("vocabulary/words")
export class BulkController {
  constructor(@Inject(BulkService) private readonly bulk: BulkService) {}

  @Post("bulk")
  @HttpCode(200)
  apply(
    @CurrentUser() user: AuthUser,
    @ValidBody(bulkWordsRoute) body: RequestBody<typeof bulkWordsRoute>,
  ): Promise<BulkWordsResult> {
    return this.bulk.apply(user.id, body.word_ids, body.action);
  }

  @Post("export")
  @HttpCode(200)
  async export(
    @CurrentUser() user: AuthUser,
    @ValidBody(exportWordsRoute) body: RequestBody<typeof exportWordsRoute>,
    @Res({ passthrough: true }) res: Response,
  ): Promise<string> {
    const file = await this.bulk.exportAnki(user.id, body.word_ids);
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Content-Disposition", `attachment; filename="${ANKI_EXPORT_FILENAME}"`);
    return file;
  }
}
