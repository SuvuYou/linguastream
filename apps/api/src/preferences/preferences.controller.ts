import { Controller, Get, Inject, Patch } from "@nestjs/common";
import { updatePreferencesRoute, type RequestBody, type UserPreferences } from "@linguastream/contracts";
import type { AuthUser } from "../auth/auth-user";
import { CurrentUser } from "../auth/current-user.decorator";
import { ValidBody } from "../http/valid-input.decorators";
import { PreferencesRepository } from "./preferences.repository";

@Controller("preferences")
export class PreferencesController {
  constructor(@Inject(PreferencesRepository) private readonly preferences: PreferencesRepository) {}

  @Get()
  read(@CurrentUser() user: AuthUser): Promise<UserPreferences> {
    return this.preferences.read(user.id);
  }

  @Patch()
  update(
    @CurrentUser() user: AuthUser,
    @ValidBody(updatePreferencesRoute) body: RequestBody<typeof updatePreferencesRoute>,
  ): Promise<UserPreferences> {
    return this.preferences.update(user.id, body);
  }
}
