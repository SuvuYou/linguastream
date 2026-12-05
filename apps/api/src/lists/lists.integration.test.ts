import { ConflictException, NotFoundException, type INestApplication } from "@nestjs/common";
import { WordList, WordLists } from "@linguastream/contracts";
import request from "supertest";
import { TEST_WEB_ORIGIN, createTestApp } from "../test/auth-fakes";
import { ListsService } from "./lists.service";

const LIST = "0190f3c2-7d1a-7c00-8a00-000000000001";
const ROW: WordList = {
  id: LIST,
  name: "Hamburg",
  description: null,
  icon: "H",
  color: "#83BAE7",
  words: 3,
  due: 1,
  created_at: "2026-12-04T12:00:00.000Z",
  card_layout: null,
};

describe("/api/lists", () => {
  let app: INestApplication;
  let lists: Record<"all" | "create" | "update" | "delete", ReturnType<typeof vi.fn>>;

  beforeEach(async () => {
    lists = {
      all: vi.fn(async () => [ROW]),
      create: vi.fn(async () => ROW),
      update: vi.fn(async () => ROW),
      delete: vi.fn(async () => ({ list_id: LIST })),
    };
    app = await createTestApp({ providers: [{ token: ListsService, value: lists }] });
  });

  afterEach(async () => {
    await app.close();
  });

  const call = (method: "get" | "post" | "patch" | "delete", path: string) =>
    request(app.getHttpServer())[method](path).set("Cookie", "session=valid-session-cookie").set("Origin", TEST_WEB_ORIGIN);

  it("lists, creates, edits and deletes", async () => {
    expect(WordLists.parse((await call("get", "/api/lists").expect(200)).body)).toEqual({ lists: [ROW] });
    await call("post", "/api/lists").send({ name: " Hamburg ", color: "#83BAE7" }).expect(201);
    expect(lists.create).toHaveBeenCalledWith("user-1", { name: "Hamburg", color: "#83BAE7" });
    await call("patch", `/api/lists/${LIST}`).send({ icon: "✈" }).expect(200);
    expect(lists.update).toHaveBeenCalledWith("user-1", LIST, { icon: "✈" });
    expect((await call("delete", `/api/lists/${LIST}`).expect(200)).body).toEqual({ list_id: LIST });
  });

  it("validates, needs a session and passes 404 and 409 through", async () => {
    await call("post", "/api/lists").send({ name: "", color: "#83BAE7" }).expect(400);
    await call("post", "/api/lists").send({ name: "X", color: "red" }).expect(400);
    await call("patch", `/api/lists/${LIST}`).send({}).expect(400);
    await call("delete", "/api/lists/nope").expect(400);
    await request(app.getHttpServer()).get("/api/lists").expect(401);
    lists.create.mockRejectedValueOnce(new ConflictException({ error: "taken" }));
    await call("post", "/api/lists").send({ name: "Hamburg", color: "#83BAE7" }).expect(409);
    lists.update.mockRejectedValueOnce(new NotFoundException({ error: "List not found" }));
    await call("patch", `/api/lists/${LIST}`).send({ name: "X" }).expect(404);
  });
});
