import LevelStep from "@/components/features/onboarding/LevelStep";
import { nextFromSearch } from "@/lib/onboarding/next";

export default async function OnboardingLevel({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return <LevelStep next={nextFromSearch(next)} />;
}
