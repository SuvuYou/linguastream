import type { PlacementBand, PreviewWord } from "@linguastream/contracts";
import type { UserProfile } from "../users/users.repository";
import type { PlacementRepository } from "./placement.repository";
import { PlacementService } from "./placement.service";

const band: PlacementBand = { from_rank: 1, to_rank: 100, coverage: 0.5, sample: ["und"] };
const preview: PreviewWord[] = [{ text: "Heute", rank: 120 }];

const profile = (fields: Partial<UserProfile> = {}): UserProfile => ({
  id: "user-1",
  email: "user-1@linguastream.test",
  displayName: null,
  nativeLanguage: "uk",
  learningLanguage: "de",
  uiLanguage: "en",
  placementRank: 300,
  onboardedAt: null,
  isAdmin: false,
  ...fields,
});

function setup(found: UserProfile | null = profile()) {
  const repo = {
    bands: vi.fn<PlacementRepository["bands"]>(async () => [band]),
    preview: vi.fn<PlacementRepository["preview"]>(async () => preview),
    save: vi.fn<PlacementRepository["save"]>(async () => 42),
  };
  const users = { findProfile: vi.fn(async () => found) };
  return { repo, users, service: new PlacementService(repo as unknown as PlacementRepository, users) };
}

describe("PlacementService", () => {
  it("returns the bands for the learning language with the user's current rank, built once", async () => {
    const { repo, service } = setup();
    expect(await service.bands("user-1")).toEqual({ language: "de", current_rank: 300, bands: [band], preview });
    await service.bands("user-1");
    expect(repo.bands).toHaveBeenCalledTimes(1);
    expect(repo.preview).toHaveBeenCalledTimes(1);
    expect(repo.bands).toHaveBeenCalledWith("de");
  });

  it("builds the bands again after a failed attempt", async () => {
    const { repo, service } = setup();
    repo.bands.mockRejectedValueOnce(new Error("db down"));
    await expect(service.bands("user-1")).rejects.toThrow("db down");
    expect((await service.bands("user-1")).bands).toEqual([band]);
  });

  it("places in the learning language and reports the count", async () => {
    const { repo, service } = setup();
    expect(await service.place("user-1", 1000)).toEqual({ rank: 1000, known_from_placement: 42 });
    expect(repo.save).toHaveBeenCalledWith("user-1", "de", 1000);
  });

  it("answers 401 for a user that no longer exists", async () => {
    const { repo, service } = setup(null);
    await expect(service.place("gone", 100)).rejects.toMatchObject({ status: 401 });
    expect(repo.save).not.toHaveBeenCalled();
  });
});
