import type { INestApplication } from "@nestjs/common";
import { ConnectionDeleted, SetWordStatus, VocabularyWordDetail, WordConnections, WordDeleted } from "@linguastream/contracts";
import request from "supertest";
import { TEST_WEB_ORIGIN, createTestApp } from "../test/auth-fakes";
import { VocabularyWordService } from "./vocabulary-word.service";
import { VocabularyRepository } from "./vocabulary.repository";
import { WordConnectionsService } from "./word-connections.service";

const WORD = "0190f3c2-7d1a-7c00-8a00-000000000001";
const CONNECTION = "0190f3c2-7d1a-7c00-8a00-000000000002";
const CONNECTIONS: WordConnections = {
  word_id: WORD,
  lemma: "Hund",
  total: 0,
  page: 1,
  page_size: 20,
  video_total: 0,
  videos: [],
};
const DETAIL: VocabularyWordDetail = {
  word_id: WORD,
  own_translation: "пес",
  sense_translations: [],
  note: null,
  language: "de",
  lemma: "Hund",
  status: "learning",
  front_connection_id: null,
  places: [],
  places_total: 0,
};

describe("vocabulary API", () => {
  let app: INestApplication;
  let repo: { setStatus: ReturnType<typeof vi.fn>; deleteWord: ReturnType<typeof vi.fn> };
  let words: { get: ReturnType<typeof vi.fn>; update: ReturnType<typeof vi.fn> };
  let connections: { connections: ReturnType<typeof vi.fn>; deleteConnection: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    repo = {
      setStatus: vi.fn(async () => {}),
      deleteWord: vi.fn(async (_u: string, id: string) => (id === WORD ? { language: "de", lemma: "Hund" } : null)),
    };
    words = {
      get: vi.fn(async (_u: string, id: string) => (id === WORD ? DETAIL : null)),
      update: vi.fn(async (_u: string, id: string) => (id === WORD ? DETAIL : null)),
    };
    connections = {
      connections: vi.fn(async (_u: string, id: string) => (id === WORD ? CONNECTIONS : null)),
      deleteConnection: vi.fn(async (_u: string, id: string, connection: string) =>
        id === WORD && connection === CONNECTION ? { word_id: WORD, connections: 2 } : null,
      ),
    };
    app = await createTestApp({
      providers: [
        { token: VocabularyRepository, value: repo },
        { token: VocabularyWordService, value: words },
        { token: WordConnectionsService, value: connections },
      ],
    });
  });

  afterEach(async () => {
    await app.close();
  });

  const put = (body: object, origin = TEST_WEB_ORIGIN) =>
    request(app.getHttpServer())
      .put("/api/vocabulary/status")
      .set("Cookie", "session=valid-session-cookie")
      .set("Origin", origin)
      .send(body);

  it("sets the user's status for a lemma", async () => {
    const res = await put({ language: "de", lemma: "Hund", status: "known" }).expect(200);
    expect(SetWordStatus.parse(res.body)).toEqual({ language: "de", lemma: "Hund", status: "known" });
    expect(repo.setStatus).toHaveBeenCalledWith("user-1", { language: "de", lemma: "Hund", status: "known" });
  });

  it("answers 400 for a bad status, 403 from another origin and 401 without a session", async () => {
    await put({ language: "de", lemma: "Hund", status: "mastered" }).expect(400);
    await put({ language: "de", lemma: "Hund", status: "known" }, "https://evil.example").expect(403);
    await request(app.getHttpServer())
      .put("/api/vocabulary/status")
      .send({ language: "de", lemma: "Hund", status: "known" })
      .expect(401);
    expect(repo.setStatus).not.toHaveBeenCalled();
  });

  const auth = (req: request.Test) => req.set("Cookie", "session=valid-session-cookie").set("Origin", TEST_WEB_ORIGIN);

  it("reads a saved word and answers 404 for anything else", async () => {
    const res = await auth(request(app.getHttpServer()).get(`/api/vocabulary/words/${WORD}`)).expect(200);
    expect(VocabularyWordDetail.parse(res.body)).toEqual(DETAIL);
    expect(words.get).toHaveBeenCalledWith("user-1", WORD);
    await auth(request(app.getHttpServer()).get("/api/vocabulary/words/0190f3c2-7d1a-7c00-8a00-000000000009")).expect(404);
    await auth(request(app.getHttpServer()).get("/api/vocabulary/words/nope")).expect(400);
    await request(app.getHttpServer()).get(`/api/vocabulary/words/${WORD}`).expect(401);
  });

  it("patches a word with validated fields", async () => {
    await auth(request(app.getHttpServer()).patch(`/api/vocabulary/words/${WORD}`))
      .send({ own_translation: " пес ", note: null })
      .expect(200);
    expect(words.update).toHaveBeenCalledWith("user-1", WORD, { own_translation: "пес", note: null });
    await auth(request(app.getHttpServer()).patch(`/api/vocabulary/words/${WORD}`)).send({}).expect(400);
    await auth(request(app.getHttpServer()).patch(`/api/vocabulary/words/${WORD}`))
      .send({ note: "x".repeat(2001) })
      .expect(400);
    await request(app.getHttpServer()).patch(`/api/vocabulary/words/${WORD}`).send({ note: "x" }).expect(401);
  });

  it("pages a word's connections and answers 400 and 404", async () => {
    const res = await auth(request(app.getHttpServer()).get(`/api/vocabulary/words/${WORD}/connections?page=1`)).expect(200);
    expect(WordConnections.parse(res.body)).toEqual(CONNECTIONS);
    expect(connections.connections).toHaveBeenCalledWith("user-1", WORD, 1);
    await auth(request(app.getHttpServer()).get(`/api/vocabulary/words/${WORD}/connections?page=-1`)).expect(400);
    await auth(request(app.getHttpServer()).get(`/api/vocabulary/words/${CONNECTION}/connections`)).expect(404);
    await request(app.getHttpServer()).get(`/api/vocabulary/words/${WORD}/connections`).expect(401);
  });

  it("deletes one connection of the user's word", async () => {
    const path = `/api/vocabulary/words/${WORD}/connections/${CONNECTION}`;
    const res = await auth(request(app.getHttpServer()).delete(path)).expect(200);
    expect(ConnectionDeleted.parse(res.body)).toEqual({ word_id: WORD, connections: 2 });
    expect(connections.deleteConnection).toHaveBeenCalledWith("user-1", WORD, CONNECTION);
    await auth(request(app.getHttpServer()).delete(`/api/vocabulary/words/${WORD}/connections/${WORD}`)).expect(404);
    await auth(request(app.getHttpServer()).delete(`/api/vocabulary/words/${WORD}/connections/nope`)).expect(400);
    await request(app.getHttpServer()).delete(path).expect(401);
  });

  it("deletes a word from the vocabulary and answers 404 for anything else", async () => {
    const res = await auth(request(app.getHttpServer()).delete(`/api/vocabulary/words/${WORD}`)).expect(200);
    expect(WordDeleted.parse(res.body)).toEqual({ word_id: WORD, language: "de", lemma: "Hund" });
    expect(repo.deleteWord).toHaveBeenCalledWith("user-1", WORD);
    await auth(request(app.getHttpServer()).delete(`/api/vocabulary/words/${CONNECTION}`)).expect(404);
    await auth(request(app.getHttpServer()).delete("/api/vocabulary/words/nope")).expect(400);
    await request(app.getHttpServer()).delete(`/api/vocabulary/words/${WORD}`).expect(401);
  });
});
