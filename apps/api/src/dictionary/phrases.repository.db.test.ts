import { db } from "@linguastream/db";
import { PhrasesRepository } from "./phrases.repository";

const entry = (word: string, pos: string, gloss: string, language = "de") =>
  db.dictionaryEntry.create({
    data: { language, word, wordLower: word.toLowerCase(), pos, senses: [{ gloss, glosses: [gloss], tags: [] }], senseCount: 1 },
  });

describe("PhrasesRepository (Postgres)", () => {
  it("indexes the language's multi-word verbs once and reuses the index", async () => {
    await entry("Angst haben", "verb", "to be afraid");
    await entry("Angst haben", "verb", "duplicate");
    await entry("Angst", "noun", "fear");
    await entry("auf jeden Fall", "prep_phrase", "in any case");
    await entry("give up", "verb", "aufgeben", "en");
    const repo = new PhrasesRepository();
    const index = await repo.index("de");
    expect(index.byPart.get("angst")?.map((p) => [p.entry.text, p.entry.gloss])).toEqual([["Angst haben", "to be afraid"]]);
    expect(index.byPart.has("fall")).toBe(false);
    expect(index.byPart.has("give")).toBe(false);
    expect(await repo.index("de")).toBe(index);
  });
});
