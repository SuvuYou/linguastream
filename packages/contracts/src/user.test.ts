import { describe, expect, it } from "vitest";
import { CurrentUser, getCurrentUserRoute, updateUserRoute } from "./user.js";

const valid = {
  id: "u1",
  email: "learner@example.com",
  display_name: null,
  native_language: "uk",
  learning_language: "de",
  ui_language: "en",
  placement_rank: null,
  onboarded: false,
  is_admin: false,
};

describe("CurrentUser", () => {
  it("accepts the shape /api/user returns", () => {
    expect(CurrentUser.parse(valid)).toEqual(valid);
    expect(CurrentUser.parse({ ...valid, placement_rank: 1000, onboarded: true }).placement_rank).toBe(1000);
  });

  it("drops database-only fields", () => {
    const parsed = CurrentUser.parse({ ...valid, firebase_uid: "fb-1", created_at: "2026-01-01" });
    expect(parsed).not.toHaveProperty("firebase_uid");
  });

  it("rejects a missing field", () => {
    const { is_admin: _isAdmin, ...withoutAdmin } = valid;
    expect(CurrentUser.safeParse(withoutAdmin).success).toBe(false);
    const { onboarded: _onboarded, ...withoutOnboarded } = valid;
    expect(CurrentUser.safeParse(withoutOnboarded).success).toBe(false);
  });
});

describe("getCurrentUserRoute", () => {
  it("is GET /api/user", () => {
    expect(getCurrentUserRoute.method).toBe("GET");
    expect(getCurrentUserRoute.path).toBe("/api/user");
  });
});

describe("updateUserRoute", () => {
  const body = updateUserRoute.body!;

  it("is PATCH /api/user", () => {
    expect(updateUserRoute.method).toBe("PATCH");
    expect(updateUserRoute.path).toBe("/api/user");
  });

  it("accepts any of the v1 languages", () => {
    expect(body.safeParse({ native_language: "uk" }).success).toBe(true);
    expect(body.safeParse({ learning_language: "de", native_language: "en", ui_language: "en" }).success).toBe(true);
  });

  it("rejects other languages, empty changes and unknown keys", () => {
    expect(body.safeParse({ learning_language: "uk" }).success).toBe(false);
    expect(body.safeParse({ native_language: "de" }).success).toBe(false);
    expect(body.safeParse({ ui_language: "uk" }).success).toBe(false);
    expect(body.safeParse({}).success).toBe(false);
    expect(body.safeParse({ native_language: "en", email: "x@y.z" }).success).toBe(false);
  });
});
