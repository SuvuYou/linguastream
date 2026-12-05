import type { UsageSummary } from "@linguastream/contracts";

export const mockUsage: UsageSummary = {
  day: "2026-12-04",
  month: "2026-12",
  resets_on: "2027-01-01",
  features: [
    { feature: "videos", today: 1, month: 12 },
    { feature: "translations", today: 380, month: 4100 },
    { feature: "lookups", today: 64, month: 1830 },
    { feature: "ai_meaning", today: 21, month: 340 },
    { feature: "ai_definition", today: 0, month: 9 },
    { feature: "ai_related", today: 2, month: 27 },
    { feature: "ai_usage_tip", today: 3, month: 51 },
  ],
  transfer: { used_characters: 180_000, limit_characters: 600_000, minutes_left: 105 },
  ai_calls: { used: 340, limit: 1000 },
  paid_features_paused: false,
  month_spend_usd: 1.84,
  month_spend_cap_usd: 10,
};
