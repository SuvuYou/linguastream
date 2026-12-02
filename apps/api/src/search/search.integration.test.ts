import type { INestApplication } from "@nestjs/common";
import { SearchPage, searchLibraryRoute } from "@linguastream/contracts";
import request from "supertest";
import { createTestApp } from "../test/auth-fakes";
import { SearchService } from "./search.service";

describe("/api/library/search", () => {
  let app: INestApplication;
  let searches: { search: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    searches = {
      search: vi.fn(async (_userId: string, query: string, page: number) => ({
        query,
        word: null,
        items: [],
        page,
        page_size: 20,
        total: 0,
      })),
    };
    app = await createTestApp({ providers: [{ token: SearchService, value: searches }] });
  });

  afterEach(async () => {
    await app.close();
  });

  const get = (path: string) => request(app.getHttpServer()).get(path).set("Authorization", "Bearer valid-id-token");

  it("serves the path in the contract", () => {
    expect(searchLibraryRoute.path).toBe("/api/library/search");
  });

  it("searches the user's library with the trimmed query and page", async () => {
    const res = await get(`/api/library/search?q=${encodeURIComponent(" keine Ahnung ")}&page=1`).expect(200);
    expect(SearchPage.parse(res.body)).toMatchObject({ query: "keine Ahnung", page: 1 });
    expect(searches.search).toHaveBeenCalledWith("user-1", "keine Ahnung", 1, false, "original");
  });

  it("passes exact mode on", async () => {
    await get("/api/library/search?q=die&exact=1&in=both").expect(200);
    expect(searches.search).toHaveBeenCalledWith("user-1", "die", 0, true, "both");
    await get("/api/library/search?q=die&in=subtitles").expect(400);
    await get("/api/library/search?q=die&exact=yes").expect(400);
  });

  it("answers 400 for an empty or too long query and 401 without a session", async () => {
    await get("/api/library/search?q=%20%20").expect(400);
    await get(`/api/library/search?q=${"a".repeat(101)}`).expect(400);
    await request(app.getHttpServer()).get("/api/library/search?q=Hafen").expect(401);
    expect(searches.search).not.toHaveBeenCalled();
  });
});
