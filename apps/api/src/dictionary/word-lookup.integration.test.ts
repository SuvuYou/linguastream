import type { INestApplication } from "@nestjs/common";
import { Logger } from "@nestjs/common";
import { SavedWord, WordLookup, WordSense, WordUses } from "@linguastream/contracts";
import request from "supertest";
import { InMemoryUsageStore, TEST_WEB_ORIGIN, createTestApp } from "../test/auth-fakes";
import { UsageStore } from "../usage/usage-store";
import { WordLookupService } from "./word-lookup.service";
import { SenseService } from "./sense.service";
import { WordSaveService } from "./word-save.service";

const VIDEO_ID = "0190f3c2-7d1a-7c00-8a00-000000000001";

const RESULT: WordLookup = {
  video_id: VIDEO_ID,
  line_index: 4,
  line: { text: "Der Hund läuft.", translation: null },
  word: { i: 1, text: "Hund", pos: "NOUN", morph: null },
  language: "de",
  native_language: "uk",
  lemma: "Hund",
  status: "unknown",
  rank: 812,
  gloss: "dog",
  gloss_language: "en",
  entries: [],
  forms: [{ form: "Hunde", pos: "noun", tags: ["nominative", "plural"] }],
  split: null,
  ai: null,
  connections: 0,
  saved_here: false,
  personal: null,
};

describe("word lookup API", () => {
  let app: INestApplication;
  let lookups: { lookup: ReturnType<typeof vi.fn>; uses: ReturnType<typeof vi.fn> };
  let saves: { save: ReturnType<typeof vi.fn> };
  let senses: { get: ReturnType<typeof vi.fn>; set: ReturnType<typeof vi.fn> };
  let usage: InMemoryUsageStore;

  beforeEach(async () => {
    lookups = {
      lookup: vi.fn(async ({ userId, i }: { userId: string; i: number }) => (userId === "user-1" && i === 1 ? RESULT : null)),
      uses: vi.fn(async (_userId: string, videoId: string, lemma: string) =>
        videoId === VIDEO_ID ? { lemma, uses: [{ line_index: 4, i: 1, start_ms: 9000, text: "Der Hund bellt.", marks: ["Hund"] }] } : null,
      ),
    };
    saves = {
      save: vi.fn(async ({ i }: { i: number }) =>
        i === 1 ? { language: "de", lemma: "Hund", status: "learning", connections: 1, already_saved: false } : null,
      ),
    };
    const pick = { entry_word: "Hund", entry_pos: "noun", sense_index: 0, gloss: "пес", source: "ai" };
    senses = {
      get: vi.fn(async ({ i }: { i: number }) => (i === 1 ? { pick, reason: null } : null)),
      set: vi.fn(async ({ i }: { i: number }, choice: { sense_index: number }) =>
        i !== 1 ? null : choice.sense_index > 0 ? "invalid" : { pick: { ...pick, source: "user", gloss: null }, reason: null },
      ),
    };
    usage = new InMemoryUsageStore();
    app = await createTestApp({
      providers: [
        { token: UsageStore, value: usage },
        { token: WordLookupService, value: lookups },
        { token: WordSaveService, value: saves },
        { token: SenseService, value: senses },
      ],
    });
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await app.close();
  });

  const get = (path: string) => request(app.getHttpServer()).get(path).set("Authorization", "Bearer valid-id-token");

  it("returns the lookup with its timing", async () => {
    const res = await get(`/api/videos/${VIDEO_ID}/lines/4/words/1`).expect(200);
    expect(WordLookup.parse(res.body)).toEqual(RESULT);
    expect(res.headers["server-timing"]).toMatch(/^lookup;dur=\d+$/);
    expect(lookups.lookup).toHaveBeenCalledWith({ userId: "user-1", videoId: VIDEO_ID, index: 4, i: 1 });
  });

  it("warns when a lookup goes over budget, without the word", async () => {
    const warn = vi.spyOn(Logger.prototype, "warn").mockImplementation(() => {});
    lookups.lookup.mockImplementationOnce(async () => {
      await new Promise((resolve) => setTimeout(resolve, 220));
      return RESULT;
    });
    await get(`/api/videos/${VIDEO_ID}/lines/4/words/1`).expect(200);
    expect(warn).toHaveBeenCalledWith(expect.stringMatching(/^Word lookup took \d+ ms \(budget 200 ms\)$/));
  });

  it("counts each found lookup for the user, and not the misses", async () => {
    await get(`/api/videos/${VIDEO_ID}/lines/4/words/1`).expect(200);
    await get(`/api/videos/${VIDEO_ID}/lines/4/words/2`).expect(404);
    await vi.waitFor(() =>
      expect([...usage.values].filter(([key]) => key.startsWith("usage:feature:lookups:user-1:")).map(([, n]) => n)).toEqual([1, 1]),
    );
  });

  it("answers 404 for an unknown word, 400 for bad input and 401 without a session", async () => {
    await get(`/api/videos/${VIDEO_ID}/lines/4/words/2`).expect(404);
    await get(`/api/videos/${VIDEO_ID}/lines/-1/words/1`).expect(400);
    await get(`/api/videos/nope/lines/4/words/1`).expect(400);
    await request(app.getHttpServer()).get(`/api/videos/${VIDEO_ID}/lines/4/words/1`).expect(401);
  });

  describe("GET uses", () => {
    it("lists the lemma's uses in the video, with an encoded lemma", async () => {
      const res = await get(`/api/videos/${VIDEO_ID}/words/${encodeURIComponent("Lehrer:in")}/uses`).expect(200);
      expect(WordUses.parse(res.body)).toEqual({
        lemma: "Lehrer:in",
        uses: [{ line_index: 4, i: 1, start_ms: 9000, text: "Der Hund bellt.", marks: ["Hund"] }],
      });
      expect(lookups.uses).toHaveBeenCalledWith("user-1", VIDEO_ID, "Lehrer:in");
    });

    it("answers 404 for a video that isn't the user's, 400 for a bad id and 401 without a session", async () => {
      await get("/api/videos/0190f3c2-7d1a-7c00-8a00-00000000dead/words/Hund/uses").expect(404);
      await get("/api/videos/nope/words/Hund/uses").expect(400);
      await request(app.getHttpServer()).get(`/api/videos/${VIDEO_ID}/words/Hund/uses`).expect(401);
    });
  });

  describe("POST save", () => {
    const post = (path: string, origin = TEST_WEB_ORIGIN) =>
      request(app.getHttpServer())
        .post(path)
        .set("Cookie", "session=valid-session-cookie")
        .set("Origin", origin);

    it("saves the word at that position", async () => {
      const res = await post(`/api/videos/${VIDEO_ID}/lines/4/words/1/save`).expect(200);
      expect(SavedWord.parse(res.body)).toMatchObject({ lemma: "Hund", connections: 1 });
      expect(saves.save).toHaveBeenCalledWith({ userId: "user-1", videoId: VIDEO_ID, index: 4, i: 1 });
    });

    it("answers 404 for a word without a lemma, 403 from another origin and 401 without a session", async () => {
      await post(`/api/videos/${VIDEO_ID}/lines/4/words/2/save`).expect(404);
      await post(`/api/videos/${VIDEO_ID}/lines/4/words/1/save`, "https://evil.example").expect(403);
      await request(app.getHttpServer()).post(`/api/videos/${VIDEO_ID}/lines/4/words/1/save`).expect(401);
    });
  });

  describe("sense", () => {
    const path = `/api/videos/${VIDEO_ID}/lines/4/words/1/sense`;
    const put = (body: object, origin = TEST_WEB_ORIGIN) =>
      request(app.getHttpServer()).put(path).set("Cookie", "session=valid-session-cookie").set("Origin", origin).send(body);

    it("returns the sense in context, 404 for a word without a lemma", async () => {
      const res = await get(path).expect(200);
      expect(WordSense.parse(res.body).pick).toMatchObject({ gloss: "пес", source: "ai" });
      await get(`/api/videos/${VIDEO_ID}/lines/4/words/2/sense`).expect(404);
    });

    it("sets the learner's choice, rejecting senses that don't exist", async () => {
      const res = await put({ entry_word: "Hund", entry_pos: "noun", sense_index: 0 }).expect(200);
      expect(WordSense.parse(res.body).pick).toMatchObject({ source: "user" });
      expect(senses.set).toHaveBeenCalledWith(
        { userId: "user-1", videoId: VIDEO_ID, index: 4, i: 1 },
        { entry_word: "Hund", entry_pos: "noun", sense_index: 0 },
      );
      await put({ entry_word: "Hund", entry_pos: "noun", sense_index: 3 }).expect(400);
      await put({ entry_word: "Hund" }).expect(400);
      await put({ entry_word: "Hund", entry_pos: "noun", sense_index: 0 }, "https://evil.example").expect(403);
    });
  });
});
