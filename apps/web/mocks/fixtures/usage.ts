import type { UsageSummary } from "@linguastream/contracts";

export const mockUsage: UsageSummary = {
  day: "2026-12-04",
  transfer: { used_characters: 180_000, limit_characters: 600_000, minutes_left: 105 },
  ai_calls: { used: 340, limit: 1000 },
  paid_features_paused: false,
  month_spend_usd: 1.84,
  month_spend_cap_usd: 10,
};
