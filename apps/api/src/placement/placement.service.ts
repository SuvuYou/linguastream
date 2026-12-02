import { Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import type { ApiError, PlacementBand, PlacementBands, PlacementRank, PlacementSaved } from "@linguastream/contracts";
import { UsersRepository, type UserProfile } from "../users/users.repository";
import { PlacementRepository } from "./placement.repository";

@Injectable()
export class PlacementService {
  private readonly cache = new Map<string, Promise<PlacementBand[]>>();

  constructor(
    @Inject(PlacementRepository) private readonly placement: PlacementRepository,
    @Inject(UsersRepository) private readonly users: Pick<UsersRepository, "findProfile">,
  ) {}

  async bands(userId: string): Promise<PlacementBands> {
    const profile = await this.profile(userId);
    const language = profile.learningLanguage;
    let bands = this.cache.get(language);
    if (!bands) {
      bands = this.placement.bands(language);
      this.cache.set(language, bands);
      bands.catch(() => this.cache.delete(language));
    }
    return { language, current_rank: profile.placementRank, bands: await bands };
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
