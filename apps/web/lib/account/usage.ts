import type { FeatureUsage, UsageFeature } from "@linguastream/contracts";

export const USAGE_FEATURE_LABELS: Record<UsageFeature, string> = {
  videos: "Videos added",
  translations: "Sentence translations",
  lookups: "Word lookups",
  ai_meaning: "Meaning picks (AI)",
  ai_definition: "Definitions (AI)",
  ai_related: "Related words (AI)",
  ai_usage_tip: "Usage tips (AI)",
};

export function resetDate(isoDate: string): string {
  const [year, month, day] = isoDate.split("-").map(Number) as [number, number, number];
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "UTC" }).format(
    new Date(Date.UTC(year, month - 1, day)),
  );
}

export function featureRows(features: readonly FeatureUsage[]) {
  return features.map((usage) => ({ ...usage, label: USAGE_FEATURE_LABELS[usage.feature] }));
}
