import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = ["Languages", "Your level"];

export default function OnboardingSteps({
  current,
  done,
}: {
  current: 1 | 2;
  done?: string;
}) {
  return (
    <ol aria-label="Steps" className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-[13px] text-text-3 max-[480px]:gap-x-4">
      {STEPS.map((label, i) => {
        const step = i + 1;
        const isDone = step < current;
        const isCurrent = step === current;
        return (
          <li key={label} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden="true" className="h-px w-4 bg-border max-[480px]:hidden" />}
            <span
              aria-current={isCurrent ? "step" : undefined}
              className={cn("flex items-center gap-1.5", isCurrent && "text-foreground")}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-[22px] items-center justify-center rounded-full bg-raised-2 font-mono text-[11px] text-text-2",
                  isDone && "bg-primary/18 text-accent-text",
                  isCurrent && "bg-primary text-primary-foreground",
                )}
              >
                {isDone ? <Check className="size-3.5" /> : step}
              </span>
              {isDone && done ? done : label}
              {isDone && <span className="sr-only"> (done)</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
