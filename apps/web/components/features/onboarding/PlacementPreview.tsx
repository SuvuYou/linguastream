import type { PlacementBand, PreviewWord } from "@linguastream/contracts";
import { coverageAt, formatCount, isUnknownAt } from "@/lib/onboarding/placement";

export default function PlacementPreview({
  bands,
  preview,
  chosen,
  children,
}: {
  bands: PlacementBand[];
  preview: PreviewWord[];
  chosen: number | null;
  children: React.ReactNode;
}) {
  const percent = chosen === null ? 0 : Math.round(coverageAt(bands, chosen) * 100);

  return (
    <section
      aria-label="Preview"
      className="flex flex-col gap-4 self-start rounded-[18px] bg-panel p-5 min-[900px]:sticky min-[900px]:top-6"
    >
      {preview.length > 0 && (
        <div className="flex flex-col gap-2">
          <h2 className="text-[13px] font-semibold text-text-3">A typical video line</h2>
          <p lang="de" className="text-base leading-[1.7]">
            {preview.map((word, i) => (
              <span key={i}>
                {i > 0 && " "}
                {chosen !== null && isUnknownAt(word, chosen) ? (
                  <span className="rounded-[5px] bg-unknown px-1 text-unknown-ink">
                    {word.text}
                    <span className="sr-only"> (new)</span>
                  </span>
                ) : (
                  word.text
                )}
              </span>
            ))}
          </p>
        </div>
      )}

      <div className="flex flex-col gap-1.5" aria-live="polite">
        {chosen === null ? (
          <p className="text-[13px] text-text-2">Pick a row to see how much you would understand.</p>
        ) : chosen === 0 ? (
          <p className="text-[13px] text-text-2">Every word starts as new. You mark words as you go.</p>
        ) : (
          <>
            <p className="flex justify-between gap-3 text-[13px]">
              <span>You would know about</span>
              <b className="font-mono font-semibold">{formatCount(chosen)} words</b>
            </p>
            <div
              role="meter"
              aria-label="Words of a typical video you would know"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={percent}
              className="h-2 overflow-hidden rounded-[4px] bg-raised-2"
            >
              <span className="block h-2 rounded-[4px] bg-primary" style={{ width: `${percent}%` }} />
            </div>
            <p className="text-[13px] text-text-2">
              That covers about <span className="font-mono">{percent}%</span> of the words in a typical video.
            </p>
          </>
        )}
      </div>

      {children}
    </section>
  );
}
