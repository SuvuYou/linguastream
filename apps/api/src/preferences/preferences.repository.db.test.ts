import { db } from "@linguastream/db";
import { PreferencesRepository } from "./preferences.repository";

const repo = new PreferencesRepository();

let n = 0;
async function user() {
  n++;
  return db.user.create({
    data: { firebaseUid: `pref-${n}`, email: `pref-${n}@example.com`, nativeLanguage: "uk", learningLanguage: "de" },
  });
}

describe("PreferencesRepository (Postgres)", () => {
  it("reads defaults, merges changes per user and keeps them", async () => {
    const a = await user();
    const b = await user();
    expect(await repo.read(a.id)).toEqual({ subtitle_visibility: { original: "show", translation: "show" } });

    expect(await repo.update(a.id, { subtitle_visibility: { translation: "blur" } })).toEqual({
      subtitle_visibility: { original: "show", translation: "blur" },
    });
    await repo.update(a.id, { subtitle_visibility: { original: "hide" } });

    expect(await repo.read(a.id)).toEqual({ subtitle_visibility: { original: "hide", translation: "blur" } });
    expect(await repo.read(b.id)).toEqual({ subtitle_visibility: { original: "show", translation: "show" } });
  });
});
