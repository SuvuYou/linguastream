import { Logger } from "@nestjs/common";
import { InMemoryUsageStore } from "../test/auth-fakes";
import { SpendLimiter } from "./spend-limiter";
import { berlinDay, berlinMonth, costMicroUsd, firstOfNextMonth, utcMonth } from "./usage-config";
import { UsageCounter } from "./usage-counter";
import type { UsageStore } from "./usage-store";
import { UsageService } from "./usage.service";

function setup(now = new Date("2026-11-27T10:00:00Z")) {
  const store = new InMemoryUsageStore();
  const clock = () => now;
  const spend = new SpendLimiter(store as unknown as UsageStore, clock);
  const counter = new UsageCounter(store as unknown as UsageStore, clock);
  const usage = new UsageService(store as unknown as UsageStore, spend, clock, counter);
  return { store, spend, usage, counter };
}

beforeEach(() => {
  vi.spyOn(Logger.prototype, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("usage keys", () => {
  it("counts days in Berlin time and months in UTC", () => {
    expect(berlinDay(new Date("2026-11-27T22:59:00Z"))).toBe("2026-11-27");
    expect(berlinDay(new Date("2026-11-27T23:00:00Z"))).toBe("2026-11-28");
    expect(berlinDay(new Date("2026-07-01T21:59:00Z"))).toBe("2026-07-01");
    expect(berlinDay(new Date("2026-07-01T22:00:00Z"))).toBe("2026-07-02");
    expect(utcMonth(new Date("2026-11-30T23:30:00Z"))).toBe("2026-11");
    expect(berlinMonth(new Date("2026-11-30T23:30:00Z"))).toBe("2026-12");
    expect(firstOfNextMonth("2026-11")).toBe("2026-12-01");
    expect(firstOfNextMonth("2026-12")).toBe("2027-01-01");
  });

  it("prices calls per model in micro-dollars, rounding up", () => {
    expect(costMicroUsd("gemini-3.1-flash-lite", 1_000_000, 1_000_000)).toBe(1_750_000);
    expect(costMicroUsd("gemini-3.1-flash-lite", 1, 0)).toBe(1);
    expect(costMicroUsd("unknown-model", 1000, 0)).toBe(costMicroUsd("gemini-3.5-flash", 1000, 0));
  });
});

describe("UsageService.reserveTransfer", () => {
  it("allows transfers up to the daily limit and gives characters back on refund", async () => {
    vi.stubEnv("TRANSFER_CHARS_PER_DAY", "1000");
    const { usage, store } = setup();
    const refund = await usage.reserveTransfer("u1", 800);
    await expect(usage.reserveTransfer("u1", 300)).rejects.toMatchObject({ status: 429 });
    await refund();
    await expect(usage.reserveTransfer("u1", 300)).resolves.toBeTypeOf("function");
    expect(store.values.get("usage:transfer:u1:2026-11-27")).toBe(300);
    expect(store.ttls.get("usage:transfer:u1:2026-11-27")).toBe(2 * 24 * 60 * 60);
  });

  it("says roughly how many minutes are left", async () => {
    const { usage } = setup();
    await usage.reserveTransfer("u1", 165_000 - 55_000);
    await expect(usage.reserveTransfer("u1", 60_000)).rejects.toMatchObject({
      response: { error: expect.stringContaining("About 60 minutes of video left today") },
    });
  });

  it("keeps each user's quota separate", async () => {
    vi.stubEnv("TRANSFER_CHARS_PER_DAY", "1000");
    const { usage } = setup();
    await usage.reserveTransfer("u1", 1000);
    await expect(usage.reserveTransfer("u2", 1000)).resolves.toBeTypeOf("function");
  });

  it("lets transfers through when usage can't be counted", async () => {
    const { usage, store } = setup();
    store.failing = true;
    const refund = await usage.reserveTransfer("u1", 10);
    await expect(refund()).resolves.toBeUndefined();
  });
});

describe("UsageService.summary", () => {
  it("reports today's use, and the month's spend to admins only", async () => {
    const { usage, spend } = setup();
    await usage.reserveTransfer("u1", 55_000);
    await usage.startAiCall("u1", "ai_meaning");
    await usage.count("u1", "translations", 40);
    await spend.record(2_500_000);

    const forUser = await usage.summary("u1", false);
    expect(forUser).toEqual({
      day: "2026-11-27",
      month: "2026-11",
      resets_on: "2026-12-01",
      features: [
        { feature: "videos", today: 0, month: 0 },
        { feature: "translations", today: 40, month: 40 },
        { feature: "lookups", today: 0, month: 0 },
        { feature: "ai_meaning", today: 1, month: 1 },
        { feature: "ai_definition", today: 0, month: 0 },
        { feature: "ai_related", today: 0, month: 0 },
        { feature: "ai_usage_tip", today: 0, month: 0 },
      ],
      transfer: { used_characters: 55_000, limit_characters: 165_000, minutes_left: 120 },
      ai_calls: { used: 1, limit: 200 },
      paid_features_paused: false,
    });
    expect(await usage.summary("u1", true)).toMatchObject({ month_spend_usd: 2.5, month_spend_cap_usd: 10 });
  });
});

describe("UsageCounter", () => {
  it("counts per user and feature, by Berlin day and month, with their own expiry", async () => {
    const { counter, store } = setup(new Date("2026-11-30T23:30:00Z"));
    await counter.count("u1", "lookups");
    await counter.count("u1", "lookups", 2);
    await counter.count("u2", "lookups");
    await counter.count("u1", "videos", 0);
    expect(store.values.get("usage:feature:lookups:u1:2026-12-01")).toBe(3);
    expect(store.values.get("usage:feature:lookups:u1:2026-12")).toBe(3);
    expect(store.ttls.get("usage:feature:lookups:u1:2026-12-01")).toBe(2 * 24 * 60 * 60);
    expect(store.ttls.get("usage:feature:lookups:u1:2026-12")).toBe(40 * 24 * 60 * 60);
    expect(store.values.has("usage:feature:videos:u1:2026-12")).toBe(false);
    expect((await counter.read("u2")).find((f) => f.feature === "lookups")).toEqual({ feature: "lookups", today: 1, month: 1 });
  });

  it("keeps the month across days, and a new day starts at zero", async () => {
    const store = new InMemoryUsageStore();
    let now = new Date("2026-11-27T10:00:00Z");
    const counter = new UsageCounter(store as unknown as UsageStore, () => now);
    await counter.count("u1", "videos");
    now = new Date("2026-11-28T10:00:00Z");
    await counter.count("u1", "videos");
    expect((await counter.read("u1"))[0]).toEqual({ feature: "videos", today: 1, month: 2 });
  });

  it("never fails the caller when the store is down, and logs no user data", async () => {
    const warn = vi.spyOn(Logger.prototype, "warn").mockImplementation(() => {});
    const { counter, store } = setup();
    store.failing = true;
    await expect(counter.count("u1", "lookups")).resolves.toBeUndefined();
    expect(warn).toHaveBeenCalledWith("Usage of lookups not counted, usage store unavailable: MaxRetriesPerRequestError");
  });

  it("counts an AI call only when it is allowed", async () => {
    vi.stubEnv("AI_CALLS_PER_DAY", "1");
    const { usage, counter } = setup();
    await usage.startAiCall("u1", "ai_related");
    await expect(usage.startAiCall("u1", "ai_related")).rejects.toMatchObject({ status: 429 });
    expect((await counter.read("u1")).find((f) => f.feature === "ai_related")).toEqual({ feature: "ai_related", today: 1, month: 1 });
  });
});

describe("SpendLimiter", () => {
  it("adds up the month's spend and stops at the cap, logging once", async () => {
    vi.stubEnv("MONTHLY_SPEND_CAP_USD", "1");
    const warn = vi.spyOn(Logger.prototype, "warn").mockImplementation(() => {});
    const { spend, store } = setup();
    await spend.record(600_000);
    expect(await spend.canSpend()).toBe(true);
    await spend.record(400_000);
    expect(await spend.canSpend()).toBe(false);
    expect(await spend.canSpend()).toBe(false);
    expect(store.values.get("usage:spend:2026-11")).toBe(1_000_000);
    expect(warn.mock.calls.filter(([m]) => String(m).includes("spend cap reached"))).toHaveLength(1);
  });

  it("ignores zero costs", async () => {
    const { spend, store } = setup();
    await spend.record(0);
    expect(store.values.size).toBe(0);
  });
});
