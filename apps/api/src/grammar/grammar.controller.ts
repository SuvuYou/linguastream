import { Controller, Get, Inject, NotFoundException } from "@nestjs/common";
import { getLineGrammarRoute, type ApiError, type LineGrammar, type RequestParams } from "@linguastream/contracts";
import type { AuthUser } from "../auth/auth-user";
import { CurrentUser } from "../auth/current-user.decorator";
import { ValidParams } from "../http/valid-input.decorators";
import { GrammarService } from "./grammar.service";

@Controller("videos")
export class GrammarController {
  constructor(@Inject(GrammarService) private readonly grammar: GrammarService) {}

  @Get(":videoId/lines/:index/grammar")
  async line(
    @CurrentUser() user: AuthUser,
    @ValidParams(getLineGrammarRoute) params: RequestParams<typeof getLineGrammarRoute>,
  ): Promise<LineGrammar> {
    const grammar = await this.grammar.line(user.id, params.videoId, params.index);
    if (!grammar) throw new NotFoundException({ error: "Line not found" } satisfies ApiError);
    return grammar;
  }
}
