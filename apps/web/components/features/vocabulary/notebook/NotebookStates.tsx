import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export function NotebookLoading() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-2">
      {Array.from({ length: 5 }, (_, k) => (
        <Skeleton key={k} className="h-16 w-full" />
      ))}
    </div>
  );
}

export function NotebookError({ onRetry }: { onRetry(): void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-xl bg-panel px-6 py-10 text-center text-sm text-text-2">
      Couldn&apos;t load your vocabulary.
      <Button size="sm" variant="secondary" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

export function NotebookEmpty() {
  return (
    <div role="status" className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border px-6 py-16 text-center">
      <p className="font-semibold">Your vocabulary is empty</p>
      <p className="text-sm text-text-2">Save a word or set its status in a video or in search (⌘K), and it shows up here.</p>
    </div>
  );
}

export function NotebookNoMatch({ onClear }: { onClear(): void }) {
  return (
    <div role="status" className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border px-6 py-12 text-center">
      <p className="font-semibold">No words match</p>
      <Button variant="secondary" size="sm" onClick={onClear}>
        Clear filters
      </Button>
    </div>
  );
}
