import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { Client } from "pg";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { db } from "../src/client.js";
import { importThesaurus, parseThesaurusLine } from "../src/dictionary/thesaurus.js";

describe("parseThesaurusLine", () => {
  it("splits a synonym set and turns labels into tags", () => {
    expect(parseThesaurusLine("anfangen;beginnen;loslegen (ugs.);(sich) anschicken (geh., veraltet);starten")).toEqual([
      { word: "anfangen", tags: [] },
      { word: "beginnen", tags: [] },
      { word: "loslegen", tags: ["colloquial"] },
      { word: "anschicken", tags: ["formal", "dated"] },
      { word: "starten", tags: [] },
    ]);
  });

  it("skips comments, blank parts and repeats", () => {
    expect(parseThesaurusLine("# OpenThesaurus - Textversion")).toEqual([]);
    expect(parseThesaurusLine("   ")).toEqual([]);
    expect(parseThesaurusLine("Haus;;Haus;Gebäude (Plural);")).toEqual([
      { word: "Haus", tags: [] },
      { word: "Gebäude", tags: [] },
    ]);
  });
});

describe("importThesaurus (Postgres)", () => {
  let client: Client;
  const dir = mkdtempSync(path.join(tmpdir(), "thes-"));
  const file = path.join(dir, "openthesaurus.txt");
  writeFileSync(file, ["# header", "anfangen;beginnen;loslegen (ugs.)", "einzeln", "Hund;Köter (derb)"].join("\n"));

  beforeEach(async () => {
    client = new Client({ connectionString: process.env.DATABASE_URL });
    await client.connect();
  });

  afterEach(async () => {
    await client.end();
  });

  it("loads sets with lowercase keys and replaces the language's rows", async () => {
    await db.thesaurusTerm.create({ data: { language: "de", synset: 99, word: "alt", wordLower: "alt" } });
    await db.thesaurusTerm.create({ data: { language: "fr", synset: 1, word: "chien", wordLower: "chien" } });
    expect(await importThesaurus(client, file)).toMatchObject({ sets: 2, terms: 5 });
    const rows = await db.thesaurusTerm.findMany({ orderBy: { id: "asc" }, select: { language: true, synset: true, word: true, wordLower: true, tags: true } });
    expect(rows).toEqual([
      { language: "fr", synset: 1, word: "chien", wordLower: "chien", tags: [] },
      { language: "de", synset: 1, word: "anfangen", wordLower: "anfangen", tags: [] },
      { language: "de", synset: 1, word: "beginnen", wordLower: "beginnen", tags: [] },
      { language: "de", synset: 1, word: "loslegen", wordLower: "loslegen", tags: ["colloquial"] },
      { language: "de", synset: 2, word: "Hund", wordLower: "hund", tags: [] },
      { language: "de", synset: 2, word: "Köter", wordLower: "köter", tags: ["vulgar"] },
    ]);
  });
});
