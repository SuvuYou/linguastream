import LanguagesStep from "@/components/features/onboarding/LanguagesStep";
import { nextFromSearch } from "@/lib/onboarding/next";

export default async function Onboarding({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  return <LanguagesStep next={nextFromSearch(next)} />;
}
