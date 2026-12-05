"use client";

import CardEditingScreen from "./CardEditingScreen";
import ReviewScreen from "./ReviewScreen";
import {
  ReviewSessionProvider,
  useReviewSessionContext,
} from "./ReviewSessionContext";

function CurrentScreen() {
  const { editing } = useReviewSessionContext();
  return editing ? <CardEditingScreen /> : <ReviewScreen />;
}

export default function Review({ listId }: { listId?: string }) {
  return (
    <ReviewSessionProvider listId={listId}>
      <CurrentScreen />
    </ReviewSessionProvider>
  );
}
