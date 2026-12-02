import type { INestApplication } from "@nestjs/common";
import { ApiError, CurrentUser, getCurrentUserRoute, updateUserRoute } from "@linguastream/contracts";
import request from "supertest";
import { TEST_WEB_ORIGIN, createTestApp, fakeUsersRepository } from "../test/auth-fakes";
import { UsersRepository } from "./users.repository";

describe("/api/user", () => {
  let app: INestApplication;
  let users: ReturnType<typeof fakeUsersRepository>;

  beforeEach(async () => {
    users = fakeUsersRepository();
    app = await createTestApp({ providers: [{ token: UsersRepository, value: users }] });
  });

  afterEach(async () => {
    await app.close();
  });

  const auth = (req: request.Test) => req.set("Cookie", "session=valid-session-cookie").set("Origin", TEST_WEB_ORIGIN);

  it("serves the paths in the contract", () => {
    expect([getCurrentUserRoute.path, updateUserRoute.path]).toEqual(["/api/user", "/api/user"]);
  });

  it("returns the signed-in user in the contract's shape", async () => {
    const res = await auth(request(app.getHttpServer()).get("/api/user")).expect(200);
    expect(CurrentUser.parse(res.body)).toEqual({
      id: "user-1",
      email: "user-1@linguastream.test",
      display_name: null,
      native_language: "uk",
      learning_language: "de",
      ui_language: "en",
      placement_rank: null,
      onboarded: false,
      is_admin: false,
    });
  });

  it("answers 401 without a session", async () => {
    const res = await request(app.getHttpServer()).get("/api/user").expect(401);
    expect(ApiError.parse(res.body)).toEqual({ error: "Unauthorized" });
    await request(app.getHttpServer()).patch("/api/user").set("Origin", TEST_WEB_ORIGIN).send({ native_language: "en" }).expect(401);
  });

  it("changes languages and returns the user", async () => {
    const res = await auth(request(app.getHttpServer()).patch("/api/user")).send({ native_language: "en" }).expect(200);
    expect(CurrentUser.parse(res.body).native_language).toBe("en");
    expect(users.updateLanguages).toHaveBeenCalledWith("user-1", {
      learningLanguage: undefined,
      nativeLanguage: "en",
      uiLanguage: undefined,
    });
  });

  it("rejects languages outside v1, empty changes, unknown keys and other origins", async () => {
    for (const body of [{ learning_language: "uk" }, { native_language: "de" }, { ui_language: "uk" }, {}, { email: "a@b.c" }]) {
      await auth(request(app.getHttpServer()).patch("/api/user")).send(body).expect(400);
    }
    await request(app.getHttpServer())
      .patch("/api/user")
      .set("Cookie", "session=valid-session-cookie")
      .set("Origin", "https://evil.example")
      .send({ native_language: "en" })
      .expect(403);
    expect(users.updateLanguages).not.toHaveBeenCalled();
  });
});
