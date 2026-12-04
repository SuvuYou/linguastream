import type { INestApplication } from "@nestjs/common";
import { BulkWordsResult } from "@linguastream/contracts";
import request from "supertest";
import { TEST_WEB_ORIGIN, createTestApp } from "../test/auth-fakes";
import { BulkService } from "./bulk.service";

const A = "0190f3c2-7d1a-7c00-8a00-000000000001";
const B = "0190f3c2-7d1a-7c00-8a00-000000000002";

describe("/api/vocabulary/words bulk and export", () => {
  let app: INestApplication;
  let bulk: { apply: ReturnType<typeof vi.fn>; exportAnki: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    bulk = {
      apply: vi.fn(async (_user: string, ids: string[], action: { type: string }) => ({ action: action.type, affected: ids.length })),
      exportAnki: vi.fn(async () => "#separator:tab\n#html:true\n#tags column:3\nHund\tdog\tlinguastream\n"),
    };
    app = await createTestApp({ providers: [{ token: BulkService, value: bulk }] });
  });

  afterEach(async () => {
    await app.close();
  });

  const post = (path: string, body: unknown) =>
    request(app.getHttpServer())
      .post(`/api/vocabulary/words/${path}`)
      .set("Cookie", "session=valid-session-cookie")
      .set("Origin", TEST_WEB_ORIGIN)
      .send(body as object);

  it("applies one action to many words", async () => {
    const res = await post("bulk", { word_ids: [A, B], action: { type: "set_status", status: "known" } }).expect(200);
    expect(BulkWordsResult.parse(res.body)).toEqual({ action: "set_status", affected: 2 });
    expect(bulk.apply).toHaveBeenCalledWith("user-1", [A, B], { type: "set_status", status: "known" });
  });

  it("refuses bad bodies and requests without a session", async () => {
    await post("bulk", { word_ids: [], action: { type: "delete" } }).expect(400);
    await post("bulk", { word_ids: [A, A], action: { type: "delete" } }).expect(400);
    await post("bulk", { word_ids: [A], action: { type: "rename" } }).expect(400);
    await post("export", { word_ids: ["nope"] }).expect(400);
    await request(app.getHttpServer()).post("/api/vocabulary/words/bulk").send({ word_ids: [A], action: { type: "delete" } }).expect(401);
    expect(bulk.apply).not.toHaveBeenCalled();
  });

  it("downloads the Anki file", async () => {
    const res = await post("export", { word_ids: [A] }).expect(200);
    expect(res.headers["content-type"]).toBe("text/plain; charset=utf-8");
    expect(res.headers["content-disposition"]).toBe('attachment; filename="linguastream-anki.txt"');
    expect(res.text).toContain("Hund\tdog\tlinguastream");
    expect(bulk.exportAnki).toHaveBeenCalledWith("user-1", [A]);
  });
});
