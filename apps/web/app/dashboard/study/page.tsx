import { z } from "zod";
import ReviewScreen from "@/components/features/review/ReviewScreen";

export default async function Review({ searchParams }: { searchParams: Promise<{ list?: string | string[] }> }) {
  const { list } = await searchParams;
  const listId = z.uuid().safeParse(list);
  return <ReviewScreen listId={listId.success ? listId.data : undefined} />;
}
