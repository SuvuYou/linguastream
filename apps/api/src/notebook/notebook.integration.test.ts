import type { INestApplication } from "@nestjs/common";
import { NotebookPage } from "@linguastream/contracts";
import request from "supertest";
import { TEST_WEB_ORIGIN, createTestApp } from "../test/auth-fakes";
import { NotebookService } from "./notebook.service";

const EMPTY: NotebookPage = {
  items: [],
  page: 0,
  page_size: 25,
  total: 0,
  counts: { all: 0, unknown: 0, learning: 0, known: 0, ignored: 0 },
  vocabulary_total: 0,
  video: null,
  lists: [],
};

describe("/api/vocabulary/words", () => {
  let app: INestApplication;
  let notebook: { list: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    notebook = { list: vi.fn(async () => EMPTY) };
    app = await createTestApp({ providers: [{ token: NotebookService, value: notebook }] });
  });

  afterEach(async () => {
    await app.close();
  });

  const get = (query: string) =>
    request(app.getHttpServer())
      .get(`/api/vocabulary/words${query}`)
      .set("Cookie", "session=valid-session-cookie")
      .set("Origin", TEST_WEB_ORIGIN);

  it("lists the user's words with the parsed filters", async () => {
    const res = await get("?status=known&saved=no&q=%20hafen%20&from=2026-11-01&to=2026-11-30&sort=az&page=1").expect(200);
    expect(NotebookPage.parse(res.body)).toEqual(EMPTY);
    expect(notebook.list).toHaveBeenCalledWith("user-1", {
      status: "known",
      saved: "no",
      q: "hafen",
      from: "2026-11-01",
      to: "2026-11-30",
      sort: "az",
      page: 1,
    });
  });

  it("answers 400 for bad filters and 401 without a session", async () => {
    await get("?status=mastered").expect(400);
    await get("?from=2026-12-02&to=2026-12-01").expect(400);
    await request(app.getHttpServer()).get("/api/vocabulary/words").expect(401);
    expect(notebook.list).not.toHaveBeenCalled();
  });
});
