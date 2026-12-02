import { Controller, Get, Inject, Put } from "@nestjs/common";
import {
  setPlacementRoute,
  type PlacementBands,
  type PlacementSaved,
  type RequestBody,
} from "@linguastream/contracts";
import type { AuthUser } from "../auth/auth-user";
import { CurrentUser } from "../auth/current-user.decorator";
import { RateLimit } from "../http/rate-limit";
import { ValidBody } from "../http/valid-input.decorators";
import { PlacementService } from "./placement.service";

@Controller("placement")
export class PlacementController {
  constructor(@Inject(PlacementService) private readonly placement: PlacementService) {}

  @Get()
  bands(@CurrentUser() user: AuthUser): Promise<PlacementBands> {
    return this.placement.bands(user.id);
  }

  @Put()
  @RateLimit(10)
  place(
    @CurrentUser() user: AuthUser,
    @ValidBody(setPlacementRoute) body: RequestBody<typeof setPlacementRoute>,
  ): Promise<PlacementSaved> {
    return this.placement.place(user.id, body.rank);
  }
}
