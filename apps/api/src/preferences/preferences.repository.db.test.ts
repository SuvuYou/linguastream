import { db } from "@linguastream/db";
import { DEFAULT_CARD_LAYOUT, DEFAULT_PREFERENCES } from "@linguastream/contracts";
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
    expect(await repo.read(a.id)).toEqual(DEFAULT_PREFERENCES);

    expect(await repo.update(a.id, { subtitle_visibility: { translation: "blur" } })).toEqual({
      ...DEFAULT_PREFERENCES,
      subtitle_visibility: { original: "show", translation: "blur" },
    });
    await repo.update(a.id, { subtitle_visibility: { original: "hide" } });

    await repo.update(a.id, { word_colours: { known: { on: true, swatch: "lime" } } });
    await repo.update(a.id, { line_end: "repeat" });

    expect(await repo.read(a.id)).toEqual({
      subtitle_visibility: { original: "hide", translation: "blur" },
      word_colours: { ...DEFAULT_PREFERENCES.word_colours, known: { on: true, swatch: "lime" } },
      mark_spoken_word: true,
      hover_translation: true,
      spoken_word_colour: "accent",
      read_along_style: "underline",
      line_end: "repeat",
      subtitle_style: DEFAULT_PREFERENCES.subtitle_style,
      transcript_size: "m",
      pause_while_reading: true,
      resume_on_leave: true,
      hide_controls_when_idle: false,
      word_gestures: { hover: "off", click: "popup", right_click: "cycle", shift_click: "save" },
      card_layout: DEFAULT_CARD_LAYOUT,
    });
    expect(await repo.read(b.id)).toEqual(DEFAULT_PREFERENCES);
  });
});
