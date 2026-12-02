import { Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import type { ApiError, PlacementBands, PlacementRank, PlacementSaved } from "@linguastream/contracts";
import { UsersRepository, type UserProfile } from "../users/users.repository";
import { PlacementRepository } from "./placement.repository";

@Injectable()
export class PlacementService {
  private readonly cache = new Map<string, Promise<Pick<PlacementBands, "bands" | "preview">>>();

  constructor(
    @Inject(PlacementRepository) private readonly placement: PlacementRepository,
    @Inject(UsersRepository) private readonly users: Pick<UsersRepository, "findProfile">,
  ) {}

  async bands(userId: string): Promise<PlacementBands> {
    const profile = await this.profile(userId);
    const language = profile.learningLanguage;
    let data = this.cache.get(language);
    if (!data) {
      data = Promise.all([this.placement.bands(language), this.placement.preview(language)]).then(
        ([bands, preview]) => ({ bands, preview }),
      );
      this.cache.set(language, data);
      data.catch(() => this.cache.delete(language));
    }
    return { language, current_rank: profile.placementRank, ...(await data) };
  }

  async place(userId: string, rank: PlacementRank): Promise<PlacementSaved> {
    const profile = await this.profile(userId);
    const known = await this.placement.save(userId, profile.learningLanguage, rank);
    return { rank, known_from_placement: known };
  }

  private async profile(userId: string): Promise<UserProfile> {
    const profile = await this.users.findProfile(userId);
    if (!profile) throw new UnauthorizedException({ error: "Unauthorized" } satisfies ApiError);
    return profile;
  }
}
