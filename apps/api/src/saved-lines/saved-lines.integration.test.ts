import type { INestApplication } from "@nestjs/common";
import { SavedLine, SavedLineDeleted, SavedLines } from "@linguastream/contracts";
import request from "supertest";
import { TEST_WEB_ORIGIN, createTestApp } from "../test/auth-fakes";
import { SavedLinesRepository } from "./saved-lines.repository";

const VIDEO = "0195f2c8-7d2e-7b3a-9c1d-2e3f4a5b6c7d";
const SAVED = "0195f2c8-7d2e-7b3a-9c1d-2e3f4a5b6c7e";

const LINE: SavedLine = {
  id: SAVED,
  video_id: VIDEO,
  line_id: "0195f2c8-7d2e-7b3a-9c1d-2e3f4a5b6c7f",
  start_ms: 1200,
  end_ms: 3400,
  text: "Das sollte man unbedingt probieren.",
  translation: "You should definitely try that.",
  created_at: "2026-12-03T20:00:00.000Z",
};

describe("saved lines API", () => {
  let app: INestApplication;
  let repo: {
    list: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    repo = {
      list: vi.fn(async () => [LINE]),
      save: vi.fn(async () => LINE),
      delete: vi.fn(async () => true),
    };
    app = await createTestApp({ providers: [{ token: SavedLinesRepository, value: repo }] });
  });

  afterEach(async () => {
    await app.close();
  });

  const auth = (req: request.Test) => req.set("Cookie", "session=valid-session-cookie").set("Origin", TEST_WEB_ORIGIN);
  const server = () => request(app.getHttpServer());

  it("lists the user's saved lines for a video", async () => {
    const res = await auth(server().get(`/api/videos/${VIDEO}/saved-lines`)).expect(200);
    expect(SavedLines.parse(res.body)).toEqual({ lines: [LINE] });
    expect(repo.list).toHaveBeenCalledWith("user-1", VIDEO);
    await server().get(`/api/videos/${VIDEO}/saved-lines`).expect(401);
  });

  it("saves a line by index and answers 404 for an unknown line", async () => {
    const res = await auth(server().post(`/api/videos/${VIDEO}/lines/4/save`)).expect(200);
    expect(SavedLine.parse(res.body)).toEqual(LINE);
    expect(repo.save).toHaveBeenCalledWith("user-1", VIDEO, 4);
    repo.save.mockResolvedValueOnce(null);
    await auth(server().post(`/api/videos/${VIDEO}/lines/99/save`)).expect(404);
    await auth(server().post(`/api/videos/${VIDEO}/lines/-1/save`)).expect(400);
  });

  it("deletes only the user's own saved line", async () => {
    const res = await auth(server().delete(`/api/saved-lines/${SAVED}`)).expect(200);
    expect(SavedLineDeleted.parse(res.body)).toEqual({ saved_line_id: SAVED });
    expect(repo.delete).toHaveBeenCalledWith("user-1", SAVED);
    repo.delete.mockResolvedValueOnce(false);
    await auth(server().delete(`/api/saved-lines/${SAVED}`)).expect(404);
    await auth(server().delete("/api/saved-lines/not-a-uuid")).expect(400);
  });

  it("rejects other origins", async () => {
    await server()
      .post(`/api/videos/${VIDEO}/lines/4/save`)
      .set("Cookie", "session=valid-session-cookie")
      .set("Origin", "https://evil.example")
      .expect(403);
    expect(repo.save).not.toHaveBeenCalled();
  });
});
