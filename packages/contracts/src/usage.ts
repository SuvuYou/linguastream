import { z } from "zod";
import { defineRoute } from "./route.js";

export const USAGE_FEATURES = [
  "videos",
  "translations",
  "lookups",
  "ai_meaning",
  "ai_definition",
  "ai_related",
  "ai_usage_tip",
] as const;
export const UsageFeature = z.enum(USAGE_FEATURES);
export type UsageFeature = z.infer<typeof UsageFeature>;
export type AiFeature = Extract<UsageFeature, `ai_${string}`>;

export const FeatureUsage = z.object({
  feature: UsageFeature,
  today: z.int().min(0),
  month: z.int().min(0),
});
export type FeatureUsage = z.infer<typeof FeatureUsage>;

export const UsageSummary = z.object({
  day: z.iso.date(),
  month: z.string().regex(/^\d{4}-\d{2}$/),
  resets_on: z.iso.date(),
  features: z.array(FeatureUsage),
  transfer: z.object({
    used_characters: z.int().min(0),
    limit_characters: z.int().min(0),
    minutes_left: z.int().min(0),
  }),
  ai_calls: z.object({
    used: z.int().min(0),
    limit: z.int().min(0),
  }),
  paid_features_paused: z.boolean(),
  month_spend_usd: z.number().min(0).optional(),
  month_spend_cap_usd: z.number().min(0).optional(),
});

export type UsageSummary = z.infer<typeof UsageSummary>;

export const getUsageRoute = defineRoute({
  method: "GET",
  path: "/api/usage",
  response: UsageSummary,
});
