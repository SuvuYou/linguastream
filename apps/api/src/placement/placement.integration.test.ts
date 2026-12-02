import type { INestApplication } from "@nestjs/common";
import { PlacementBands, PlacementSaved, getPlacementRoute, setPlacementRoute } from "@linguastream/contracts";
import request from "supertest";
import { TEST_WEB_ORIGIN, createTestApp } from "../test/auth-fakes";
import { PlacementRepository } from "./placement.repository";

describe("/api/placement", () => {
  let app: INestApplication;
  let repo: { bands: ReturnType<typeof vi.fn>; preview: ReturnType<typeof vi.fn>; save: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    repo = {
      bands: vi.fn(async () => [{ from_rank: 1, to_rank: 100, coverage: 0.52, sample: ["und", "haben"] }]),
      preview: vi.fn(async () => [{ text: "Heute", rank: 120 }]),
      save: vi.fn(async () => 1000),
    };
    app = await createTestApp({ providers: [{ token: PlacementRepository, value: repo }] });
  });

  afterEach(async () => {
    await app.close();
  });

  const auth = (req: request.Test) => req.set("Cookie", "session=valid-session-cookie").set("Origin", TEST_WEB_ORIGIN);

  it("serves the paths in the contract", () => {
    expect([getPlacementRoute.path, setPlacementRoute.path]).toEqual(["/api/placement", "/api/placement"]);
  });

  it("returns the bands for the user's learning language", async () => {
    const res = await auth(request(app.getHttpServer()).get("/api/placement")).expect(200);
    expect(PlacementBands.parse(res.body)).toMatchObject({ language: "de", current_rank: null });
    expect(repo.bands).toHaveBeenCalledWith("de");
  });

  it("saves a placement", async () => {
    const res = await auth(request(app.getHttpServer()).put("/api/placement")).send({ rank: 1000 }).expect(200);
    expect(PlacementSaved.parse(res.body)).toEqual({ rank: 1000, known_from_placement: 1000 });
    expect(repo.save).toHaveBeenCalledWith("user-1", "de", 1000);
  });

  it("answers 401 without a session, 400 for a rank off the band edges, 403 from another origin", async () => {
    await request(app.getHttpServer()).get("/api/placement").expect(401);
    await request(app.getHttpServer()).put("/api/placement").set("Origin", TEST_WEB_ORIGIN).send({ rank: 100 }).expect(401);
    for (const body of [{ rank: 500 }, { rank: "1000" }, {}, { rank: 100, language: "de" }]) {
      await auth(request(app.getHttpServer()).put("/api/placement")).send(body).expect(400);
    }
    await request(app.getHttpServer())
      .put("/api/placement")
      .set("Cookie", "session=valid-session-cookie")
      .set("Origin", "https://evil.example")
      .send({ rank: 100 })
      .expect(403);
    expect(repo.save).not.toHaveBeenCalled();
  });
});
