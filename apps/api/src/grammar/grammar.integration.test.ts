import type { INestApplication } from "@nestjs/common";
import { LineGrammar } from "@linguastream/contracts";
import request from "supertest";
import { TEST_WEB_ORIGIN, createTestApp } from "../test/auth-fakes";
import { GrammarRepository } from "./grammar.repository";

const VIDEO = "0195f2c8-7d2e-7b3a-9c1d-2e3f4a5b6c7d";

describe("grammar API", () => {
  let app: INestApplication;
  let repo: { line: ReturnType<typeof vi.fn>; nouns: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    repo = {
      line: vi.fn(async (_u: string, _v: string, index: number) =>
        index === 3
          ? {
              language: "de",
              words: [
                { i: 0, text: "Der", start_ms: 0, pos: "DET", head: 1, dep: "nk", morph: "Case=Nom|Gender=Masc", lemma: "der" },
                { i: 1, text: "Hund", start_ms: 100, pos: "NOUN", head: 2, dep: "sb", morph: "Case=Nom|Gender=Masc", lemma: "Hund" },
                { i: 2, text: "bellt", start_ms: 200, pos: "VERB", head: 2, dep: "ROOT", morph: "Number=Sing|Person=3|VerbForm=Fin", lemma: "bellen" },
              ],
            }
          : null,
      ),
      nouns: vi.fn(async () => new Map([["Hund", { gender: "m" }]])),
    };
    app = await createTestApp({ providers: [{ token: GrammarRepository, value: repo }] });
  });

  afterEach(async () => {
    await app.close();
  });

  const auth = (req: request.Test) => req.set("Cookie", "session=valid-session-cookie").set("Origin", TEST_WEB_ORIGIN);

  it("returns the line's phrases, verbs and genders for the user's own line", async () => {
    const res = await auth(request(app.getHttpServer()).get(`/api/videos/${VIDEO}/lines/3/grammar`)).expect(200);
    const grammar = LineGrammar.parse(res.body);
    expect(grammar.phrases).toEqual([{ words: [0, 1], case: "Nom", solid: false, reason: "parser", cue: null, gender: "m", plural: false }]);
    expect(grammar.verbs[0]).toMatchObject({ i: 2, person: 3, number: "sing", stem: "bell", ending: "t" });
    expect(grammar.words[1]).toEqual({ i: 1, text: "Hund", gender: "m" });
    expect(repo.line).toHaveBeenCalledWith("user-1", VIDEO, 3);
    expect(repo.nouns).toHaveBeenCalledWith("de", ["Hund"]);
  });

  it("answers 404 for a missing line or another user's video, 400 for bad params and 401 without a session", async () => {
    await auth(request(app.getHttpServer()).get(`/api/videos/${VIDEO}/lines/9/grammar`)).expect(404);
    await auth(request(app.getHttpServer()).get(`/api/videos/nope/lines/3/grammar`)).expect(400);
    await auth(request(app.getHttpServer()).get(`/api/videos/${VIDEO}/lines/-1/grammar`)).expect(400);
    await request(app.getHttpServer()).get(`/api/videos/${VIDEO}/lines/3/grammar`).expect(401);
  });
});
