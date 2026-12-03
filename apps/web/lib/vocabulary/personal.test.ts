import { describe, expect, it } from "vitest";
import type { DictionaryEntry, PersonalMeaning } from "@linguastream/contracts";
import { editableSense, personalTranslation, senseRefFor } from "./personal";

const sense = (gloss: string) => ({ gloss, glosses: [gloss], tags: [], example: null, example_en: null });
const aber: DictionaryEntry[] = [
  { word: "aber", pos: "conj", gender: null, plural: null, flags: [], senses: [sense("but")], ipa: [], syllables: [] },
  { word: "aber", pos: "adv", gender: null, plural: null, flags: [], senses: [sense("however"), sense("again")], ipa: [], syllables: [] },
];
const hund: DictionaryEntry[] = [{ word: "Hund", pos: "noun", gender: "m", plural: null, flags: [], senses: [sense("dog")], ipa: [], syllables: [] }];

const personal = (fields: Partial<PersonalMeaning> = {}): PersonalMeaning => ({
  word_id: "w1",
  own_translation: null,
  sense_translations: [],
  note: null,
  ...fields,
});

const again = { entry_word: "aber", entry_pos: "adv", sense_index: 1 };

describe("personal translations", () => {
  it("uses the translation for the picked sense, else the one for all meanings", () => {
    const mine = personal({
      own_translation: "але",
      sense_translations: [{ ...again, gloss: "again", text: "знову" }],
    });
    expect(personalTranslation(mine, again, aber)).toEqual({ text: "знову", scope: "sense" });
    expect(personalTranslation(mine, { ...again, sense_index: 0 }, aber)).toEqual({ text: "але", scope: "word" });
    expect(personalTranslation(mine, null, aber)).toEqual({ text: "але", scope: "word" });
    expect(personalTranslation(personal(), again, aber)).toBeNull();
    expect(personalTranslation(null, again, aber)).toBeNull();
  });

  it("ignores a sense translation whose dictionary gloss changed since", () => {
    const mine = personal({ sense_translations: [{ ...again, gloss: "once more", text: "знову" }] });
    expect(personalTranslation(mine, again, aber)).toBeNull();
  });

  it("treats a word with one sense as that sense", () => {
    expect(senseRefFor(hund, null)).toEqual({ entry_word: "Hund", entry_pos: "noun", sense_index: 0 });
    expect(senseRefFor(aber, null)).toBeNull();
    expect(senseRefFor(aber, { ...again, gloss: "x", source: "ai" } as never)).toEqual(again);
  });

  it("describes the sense being edited", () => {
    expect(editableSense(aber, again)).toEqual({ ref: again, gloss: "again", number: 2 });
    expect(editableSense(aber, { ...again, sense_index: 9 })).toBeNull();
    expect(editableSense(aber, null)).toBeNull();
  });
});
