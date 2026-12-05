"use client";

import { createContext, useContext, type ReactNode } from "react";
import { useReviewSession, type ReviewSession } from "@/hooks/useReviewSession";

const ReviewSessionContext = createContext<ReviewSession | null>(null);

export function ReviewSessionProvider({
  listId,
  children,
}: {
  listId?: string;
  children: ReactNode;
}) {
  const session = useReviewSession(listId);
  return (
    <ReviewSessionContext.Provider value={session}>
      {children}
    </ReviewSessionContext.Provider>
  );
}

export function useReviewSessionContext() {
  const session = useContext(ReviewSessionContext);
  if (!session)
    throw new Error("useReviewSessionContext needs a ReviewSessionProvider");
  return session;
}
