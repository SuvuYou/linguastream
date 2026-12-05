import { z } from "zod";
import ReviewComponent from "@/components/features/review/Review";

export default async function Review({
  searchParams,
}: {
  searchParams: Promise<{ list?: string | string[] }>;
}) {
  const { list } = await searchParams;
  const listId = z.uuid().safeParse(list);

  return <ReviewComponent listId={listId.success ? listId.data : undefined} />;
}
