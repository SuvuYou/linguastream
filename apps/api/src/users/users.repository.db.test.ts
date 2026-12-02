import { db } from "@linguastream/db";
import { UsersRepository } from "./users.repository";

const repo = new UsersRepository();

let n = 0;
async function user() {
  n++;
  return db.user.create({
    data: { firebaseUid: `users-${n}`, email: `users-${n}@example.com`, nativeLanguage: "en", learningLanguage: "de" },
  });
}

describe("UsersRepository (Postgres)", () => {
  it("starts new users with an English interface, no placement and not onboarded", async () => {
    const created = await user();
    expect(await repo.findProfile(created.id)).toMatchObject({
      uiLanguage: "en",
      placementRank: null,
      onboardedAt: null,
    });
  });

  it("changes only the languages it is given, for that user only", async () => {
    const a = await user();
    const b = await user();
    const updated = await repo.updateLanguages(a.id, { nativeLanguage: "uk", learningLanguage: undefined });
    expect(updated).toMatchObject({ nativeLanguage: "uk", learningLanguage: "de", uiLanguage: "en" });
    expect(await repo.findProfile(b.id)).toMatchObject({ nativeLanguage: "en" });
  });
});
