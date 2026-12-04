import type { INestApplication } from "@nestjs/common";
import { SavedVideoWords } from "@linguastream/contracts";
import request from "supertest";
import { TEST_WEB_ORIGIN, createTestApp } from "../test/auth-fakes";
import { SavedWordsRepository } from "./saved-words.repository";

const VIDEO = "0190f3c2-7d1a-7c00-8a00-000000000001";
const WORD = "0190f3c2-7d1a-7c00-8a00-000000000002";

describe("saved words API", () => {
  let app: INestApplication;
  let repo: { ownsVideo: ReturnType<typeof vi.fn>; connections: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    repo = {
      ownsVideo: vi.fn(async () => true),
      connections: vi.fn(async () => [
        {
          startMs: 4000,
          sentence: "Wir fangen an.",
          meaning: null,
          line: { words: [{ i: 0, text: "Wir", start_ms: 0, lemma: "wir" }, { i: 1, text: "fangen", start_ms: 0, lemma: "anfangen" }, { i: 2, text: "an.", start_ms: 0, lemma: "anfangen", particle_of: 1 }] },
          word: { id: WORD, lemma: "anfangen", ownTranslation: null },
        },
      ]),
    };
    app = await createTestApp({ providers: [{ token: SavedWordsRepository, value: repo }] });
  });

  afterEach(async () => {
    await app.close();
  });

  const auth = (req: request.Test) => req.set("Cookie", "session=valid-session-cookie").set("Origin", TEST_WEB_ORIGIN);
  const server = () => request(app.getHttpServer());

  it("lists the user's saved words of a video", async () => {
    const res = await auth(server().get(`/api/videos/${VIDEO}/saved-words`)).expect(200);
    expect(SavedVideoWords.parse(res.body).words).toEqual([
      { word_id: WORD, lemma: "anfangen", own_translation: null, meaning_gloss: null, start_ms: 4000, sentence: "Wir fangen an.", marks: [{ start: 4, end: 10 }] },
    ]);
    expect(repo.ownsVideo).toHaveBeenCalledWith("user-1", VIDEO);
  });

  it("answers 404 for another user's video, 400 for a bad id and 401 without a session", async () => {
    repo.ownsVideo.mockResolvedValueOnce(false);
    await auth(server().get(`/api/videos/${VIDEO}/saved-words`)).expect(404);
    await auth(server().get("/api/videos/nope/saved-words")).expect(400);
    await server().get(`/api/videos/${VIDEO}/saved-words`).expect(401);
    expect(repo.connections).not.toHaveBeenCalled();
  });
});
