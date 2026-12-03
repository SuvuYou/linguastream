import type { INestApplication } from "@nestjs/common";
import { DEFAULT_PREFERENCES, UserPreferences, getPreferencesRoute, updatePreferencesRoute } from "@linguastream/contracts";
import request from "supertest";
import { TEST_WEB_ORIGIN, createTestApp } from "../test/auth-fakes";
import { PreferencesRepository } from "./preferences.repository";

const SHOWN = DEFAULT_PREFERENCES;

describe("preferences API", () => {
  let app: INestApplication;
  let repo: { read: ReturnType<typeof vi.fn>; update: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    repo = {
      read: vi.fn(async () => SHOWN),
      update: vi.fn(async () => ({ ...DEFAULT_PREFERENCES, subtitle_visibility: { original: "show", translation: "blur" } })),
    };
    app = await createTestApp({ providers: [{ token: PreferencesRepository, value: repo }] });
  });

  afterEach(async () => {
    await app.close();
  });

  const auth = (req: request.Test) => req.set("Cookie", "session=valid-session-cookie").set("Origin", TEST_WEB_ORIGIN);

  it("serves the paths in the contract", () => {
    expect([getPreferencesRoute.path, updatePreferencesRoute.path]).toEqual(["/api/preferences", "/api/preferences"]);
  });

  it("returns the user's preferences", async () => {
    const res = await auth(request(app.getHttpServer()).get("/api/preferences")).expect(200);
    expect(UserPreferences.parse(res.body)).toEqual(SHOWN);
    expect(repo.read).toHaveBeenCalledWith("user-1");
    await request(app.getHttpServer()).get("/api/preferences").expect(401);
  });

  it("patches one track and returns the full preferences", async () => {
    const res = await auth(request(app.getHttpServer()).patch("/api/preferences"))
      .send({ subtitle_visibility: { translation: "blur" } })
      .expect(200);
    expect(UserPreferences.parse(res.body).subtitle_visibility.translation).toBe("blur");
    expect(repo.update).toHaveBeenCalledWith("user-1", { subtitle_visibility: { translation: "blur" } });
  });

  it("passes a word colour change through", async () => {
    await auth(request(app.getHttpServer()).patch("/api/preferences")).send({ word_colours: { mode: "text" } }).expect(200);
    expect(repo.update).toHaveBeenCalledWith("user-1", { word_colours: { mode: "text" } });
    await auth(request(app.getHttpServer()).patch("/api/preferences"))
      .send({ word_colours: { known: { swatch: "neon" } } })
      .expect(400);
  });

  it("passes a subtitle style change through and rejects a bad one", async () => {
    await auth(request(app.getHttpServer()).patch("/api/preferences"))
      .send({ subtitle_style: { original: { size: 32 } } })
      .expect(200);
    expect(repo.update).toHaveBeenCalledWith("user-1", { subtitle_style: { original: { size: 32 } } });
    await auth(request(app.getHttpServer()).patch("/api/preferences"))
      .send({ subtitle_style: { original: { size: 200 } } })
      .expect(400);
  });

  it("rejects an empty change, unknown values and other origins", async () => {
    await auth(request(app.getHttpServer()).patch("/api/preferences")).send({ subtitle_visibility: {} }).expect(400);
    await auth(request(app.getHttpServer()).patch("/api/preferences"))
      .send({ subtitle_visibility: { original: "glow" } })
      .expect(400);
    await auth(request(app.getHttpServer()).patch("/api/preferences")).send({ theme: "dark" }).expect(400);
    await request(app.getHttpServer())
      .patch("/api/preferences")
      .set("Cookie", "session=valid-session-cookie")
      .set("Origin", "https://evil.example")
      .send({ subtitle_visibility: { original: "hide" } })
      .expect(403);
    expect(repo.update).not.toHaveBeenCalled();
  });
});
