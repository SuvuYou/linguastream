import type { INestApplication } from "@nestjs/common";
import { WordEtymology, WordRelations } from "@linguastream/contracts";
import request from "supertest";
import { TEST_WEB_ORIGIN, createTestApp } from "../test/auth-fakes";
import { DictionaryRepository } from "./dictionary.repository";

const RELATED = {
  word: "Hund",
  pos: "noun",
  phrases: [{ word: "auf den Hund kommen", tags: [], note: null }],
  related: [],
  synonyms: [{ word: "Köter", tags: [], note: null }],
  antonyms: [],
};

const CONSTRUCTION = {
  word: "anfangen",
  pos: "verb",
  gloss: "to begin",
  source: "wiktionary",
  parts: [
    { word: "an-", kind: "prefix", pos: "prefix", gloss: "on, at" },
    { word: "fangen", kind: "word", pos: "verb", gloss: "to catch" },
  ],
};

describe("dictionary extras API", () => {
  let app: INestApplication;
  let repo: { relations: ReturnType<typeof vi.fn>; etymology: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    repo = {
      relations: vi.fn(async () => [RELATED]),
      etymology: vi.fn(async () => [CONSTRUCTION]),
    };
    app = await createTestApp({ providers: [{ token: DictionaryRepository, value: repo }] });
  });

  afterEach(async () => {
    await app.close();
  });

  const auth = (req: request.Test) => req.set("Cookie", "session=valid-session-cookie").set("Origin", TEST_WEB_ORIGIN);
  const server = () => request(app.getHttpServer());

  it("serves a lemma's phrases and related words", async () => {
    const res = await auth(server().get("/api/dictionary/de/Hund/related")).expect(200);
    expect(WordRelations.parse(res.body)).toEqual({ entries: [RELATED] });
    expect(repo.relations).toHaveBeenCalledWith("de", "Hund");
    await server().get("/api/dictionary/de/Hund/related").expect(401);
  });

  it("serves a lemma's construction in the user's native language, empty for unknown words", async () => {
    const res = await auth(server().get(`/api/dictionary/de/${encodeURIComponent("anfangen")}/etymology`)).expect(200);
    expect(WordEtymology.parse(res.body)).toEqual({ entries: [CONSTRUCTION] });
    expect(repo.etymology).toHaveBeenCalledWith("de", "anfangen", "uk");
    await server().get("/api/dictionary/de/anfangen/etymology").expect(401);
    repo.etymology.mockResolvedValueOnce([]);
    const empty = await auth(server().get("/api/dictionary/de/Katze/etymology")).expect(200);
    expect(empty.body).toEqual({ entries: [] });
  });

  it("validates the language", async () => {
    await auth(server().get("/api/dictionary/d/Hund/related")).expect(400);
    expect(repo.relations).not.toHaveBeenCalled();
  });
});
