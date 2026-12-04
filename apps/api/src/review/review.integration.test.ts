import type { INestApplication } from "@nestjs/common";
import { KnownHintSnoozed, ReviewGraded, ReviewQueue } from "@linguastream/contracts";
import request from "supertest";
import { TEST_WEB_ORIGIN, createTestApp } from "../test/auth-fakes";
import { ReviewService } from "./review.service";

const CARD = "0190f3c2-7d1a-7c00-8a00-000000000001";
const AT = "2026-12-01T10:00:00.000Z";

const FOREIGN = "0190f3c2-7d1a-7c00-8a00-0000000000ff";

describe("review API", () => {
  let app: INestApplication;
  let reviews: {
    queue: ReturnType<typeof vi.fn>;
    upcoming: ReturnType<typeof vi.fn>;
    grade: ReturnType<typeof vi.fn>;
    undo: ReturnType<typeof vi.fn>;
    snoozeKnownHint: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    reviews = {
      queue: vi.fn(async () => ({ cards: [], due_count: 0 })),
      upcoming: vi.fn(async (_u: string, _until: Date, list?: string) =>
        list === FOREIGN ? null : { due_count: 18 },
      ),
      grade: vi.fn(async (_u: string, cardId: string) =>
        cardId === CARD ? { card_id: CARD, state: "learning", due: AT, scheduled_days: 0, due_count: 3 } : null,
      ),
      undo: vi.fn(async (_u: string, cardId: string) =>
        cardId === CARD ? { card_id: CARD, state: "new", due: AT, scheduled_days: 0, due_count: 4 } : null,
      ),
      snoozeKnownHint: vi.fn(async (_u: string, cardId: string) => (cardId === CARD ? { known_hint_after: 9 } : null)),
    };
    app = await createTestApp({ providers: [{ token: ReviewService, value: reviews }] });
  });

  afterEach(async () => {
    await app.close();
  });

  const auth = (req: request.Test) => req.set("Cookie", "session=valid-session-cookie").set("Origin", TEST_WEB_ORIGIN);

  it("returns the queue with the default or given limit", async () => {
    const res = await auth(request(app.getHttpServer()).get("/api/review/queue")).expect(200);
    expect(ReviewQueue.parse(res.body)).toEqual({ cards: [], due_count: 0 });
    expect(reviews.queue).toHaveBeenCalledWith("user-1", 20, undefined);
    await auth(request(app.getHttpServer()).get("/api/review/queue?limit=5")).expect(200);
    expect(reviews.queue).toHaveBeenLastCalledWith("user-1", 5, undefined);
    await auth(request(app.getHttpServer()).get("/api/review/queue?limit=99")).expect(400);
    const list = "0190f3c2-7d1a-7c00-8a00-0000000000aa";
    await auth(request(app.getHttpServer()).get(`/api/review/queue?list=${list}`)).expect(200);
    expect(reviews.queue).toHaveBeenLastCalledWith("user-1", 20, list);
    reviews.queue.mockResolvedValueOnce(null as never);
    await auth(request(app.getHttpServer()).get(`/api/review/queue?list=${list}`)).expect(404);
    await auth(request(app.getHttpServer()).get("/api/review/queue?list=nope")).expect(400);
    await request(app.getHttpServer()).get("/api/review/queue").expect(401);
  });

  it("counts the cards due until a time, for one list, or answers 400 / 404", async () => {
    const until = "2026-12-05T22:59:59.999Z";
    const res = await auth(request(app.getHttpServer()).get(`/api/review/upcoming?until=${until}`)).expect(200);
    expect(res.body).toEqual({ due_count: 18 });
    expect(reviews.upcoming).toHaveBeenCalledWith("user-1", new Date(until), undefined);
    await auth(request(app.getHttpServer()).get(`/api/review/upcoming?until=${until}&list=${CARD}`)).expect(200);
    expect(reviews.upcoming).toHaveBeenLastCalledWith("user-1", new Date(until), CARD);
    await auth(request(app.getHttpServer()).get(`/api/review/upcoming?until=${until}&list=${FOREIGN}`)).expect(404);
    reviews.upcoming.mockResolvedValueOnce("out-of-range" as never);
    await auth(request(app.getHttpServer()).get(`/api/review/upcoming?until=${until}`)).expect(400);
    await auth(request(app.getHttpServer()).get("/api/review/upcoming?until=tomorrow")).expect(400);
    await auth(request(app.getHttpServer()).get("/api/review/upcoming")).expect(400);
    await request(app.getHttpServer()).get(`/api/review/upcoming?until=${until}`).expect(401);
  });

  it("grades a card", async () => {
    const res = await auth(request(app.getHttpServer()).post(`/api/review/cards/${CARD}/grade`).send({ rating: 3 })).expect(200);
    expect(ReviewGraded.parse(res.body)).toMatchObject({ card_id: CARD, due_count: 3 });
    expect(reviews.grade).toHaveBeenCalledWith("user-1", CARD, { rating: 3 });
  });

  it("answers 400 for a bad rating, 404 for another user's card and 403 from another origin", async () => {
    await auth(request(app.getHttpServer()).post(`/api/review/cards/${CARD}/grade`).send({ rating: 5 })).expect(400);
    await auth(
      request(app.getHttpServer()).post("/api/review/cards/0190f3c2-7d1a-7c00-8a00-00000000ffff/grade").send({ rating: 1 }),
    ).expect(404);
    await request(app.getHttpServer())
      .post(`/api/review/cards/${CARD}/grade`)
      .set("Cookie", "session=valid-session-cookie")
      .set("Origin", "https://evil.example")
      .send({ rating: 3 })
      .expect(403);
  });

  it("undoes the last grade, or answers 404 when there is none", async () => {
    const res = await auth(request(app.getHttpServer()).post(`/api/review/cards/${CARD}/undo`)).expect(200);
    expect(ReviewGraded.parse(res.body)).toMatchObject({ state: "new", due_count: 4 });
    await auth(request(app.getHttpServer()).post("/api/review/cards/0190f3c2-7d1a-7c00-8a00-00000000ffff/undo")).expect(404);
  });

  it("snoozes the known hint, or answers 404 when the card has none", async () => {
    const res = await auth(request(app.getHttpServer()).post(`/api/review/cards/${CARD}/known-hint/snooze`)).expect(200);
    expect(KnownHintSnoozed.parse(res.body)).toEqual({ known_hint_after: 9 });
    expect(reviews.snoozeKnownHint).toHaveBeenCalledWith("user-1", CARD);
    await auth(request(app.getHttpServer()).post("/api/review/cards/0190f3c2-7d1a-7c00-8a00-00000000ffff/known-hint/snooze")).expect(404);
    await auth(request(app.getHttpServer()).post("/api/review/cards/nope/known-hint/snooze")).expect(400);
    await request(app.getHttpServer()).post(`/api/review/cards/${CARD}/known-hint/snooze`).expect(401);
  });
});
