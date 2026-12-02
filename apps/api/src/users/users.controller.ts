import { Controller, Get, Patch, UnauthorizedException } from "@nestjs/common";
import {
  updateUserRoute,
  type ApiError,
  type CurrentUser as CurrentUserResponse,
  type RequestBody,
} from "@linguastream/contracts";
import type { AuthUser } from "../auth/auth-user";
import { CurrentUser } from "../auth/current-user.decorator";
import { ValidBody } from "../http/valid-input.decorators";
import { UsersRepository, type UserProfile } from "./users.repository";

export function toCurrentUser(profile: UserProfile): CurrentUserResponse {
  return {
    id: profile.id,
    email: profile.email,
    display_name: profile.displayName,
    native_language: profile.nativeLanguage,
    learning_language: profile.learningLanguage,
    ui_language: profile.uiLanguage,
    placement_rank: profile.placementRank,
    onboarded: profile.onboardedAt !== null,
    is_admin: profile.isAdmin,
  };
}

@Controller("user")
export class UsersController {
  constructor(private readonly users: UsersRepository) {}

  @Get()
  async me(@CurrentUser() user: AuthUser): Promise<CurrentUserResponse> {
    const profile = await this.users.findProfile(user.id);

    if (!profile) throw new UnauthorizedException({ error: "Unauthorized" } satisfies ApiError);

    return toCurrentUser(profile);
  }

  @Patch()
  async update(
    @CurrentUser() user: AuthUser,
    @ValidBody(updateUserRoute) body: RequestBody<typeof updateUserRoute>,
  ): Promise<CurrentUserResponse> {
    const profile = await this.users.updateLanguages(user.id, {
      learningLanguage: body.learning_language,
      nativeLanguage: body.native_language,
      uiLanguage: body.ui_language,
    });
    return toCurrentUser(profile);
  }
}
