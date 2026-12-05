"use client";

import type { UsageSummary } from "@linguastream/contracts";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useUsage } from "@/hooks/useUsage";
import { featureRows, resetDate } from "@/lib/account/usage";

const number = (n: number) => n.toLocaleString("en");

function Meter({ label, used, limit, detail }: { label: string; used: number; limit: number; detail: string }) {
  const percent = limit > 0 ? Math.min(100, Math.round((used / limit) * 100)) : 0;
  return (
    <div className="flex flex-col gap-2">
      <span className="flex justify-between gap-3 text-sm">
        <span>{label}</span>
        <span className="font-mono text-[13px] text-text-2">{detail}</span>
      </span>
      <Progress value={percent} aria-label={label} />
    </div>
  );
}

function Meters({ usage }: { usage: UsageSummary }) {
  const { transfer, ai_calls } = usage;
  const spend = usage.month_spend_usd !== undefined && usage.month_spend_cap_usd !== undefined;
  return (
    <>
      {usage.paid_features_paused && (
        <p role="status" className="rounded-lg bg-[color-mix(in_srgb,var(--warning)_14%,transparent)] px-3 py-2 text-[13px] text-foreground">
          Paused: the monthly spending cap is reached. Lookups use the dictionary only until next month.
        </p>
      )}
      <Meter
        label="Adding videos"
        used={transfer.used_characters}
        limit={transfer.limit_characters}
        detail={`${transfer.minutes_left} min left`}
      />
      <Meter label="AI lookups" used={ai_calls.used} limit={ai_calls.limit} detail={`${number(ai_calls.used)} / ${number(ai_calls.limit)}`} />
      {spend && (
        <Meter
          label="Spending this month"
          used={usage.month_spend_usd!}
          limit={usage.month_spend_cap_usd!}
          detail={`$${usage.month_spend_usd!.toFixed(2)} / $${usage.month_spend_cap_usd!.toFixed(2)}`}
        />
      )}
      <p className="text-[13px] text-text-3">Limits reset at midnight. When a limit is reached, lookups fall back to the dictionary only.</p>
    </>
  );
}

function MonthSection({ usage }: { usage: UsageSummary }) {
  return (
    <section aria-labelledby="usage-month-heading" className="flex flex-col gap-2">
      <h2 id="usage-month-heading" className="text-[11px] font-semibold tracking-[0.06em] text-text-3">
        USAGE THIS MONTH
      </h2>
      <div className="flex flex-col gap-3 rounded-xl bg-raised p-4">
        <ul aria-label="Usage this month" className="flex flex-col">
          {featureRows(usage.features).map(({ feature, label, today, month }) => (
            <li key={feature} className="flex justify-between gap-3 border-t border-border py-2 text-sm first:border-t-0 first:pt-0">
              <span>{label}</span>
              <span className="font-mono text-[13px]">
                {number(month)} <span className="text-text-3">· {number(today)} today</span>
              </span>
            </li>
          ))}
        </ul>
        <p className="text-[13px] text-text-3">Counts start again on {resetDate(usage.resets_on)}.</p>
      </div>
    </section>
  );
}

export default function UsageSection() {
  const usage = useUsage();
  return (
    <>
      <TodaySection usage={usage} />
      {usage.data && <MonthSection usage={usage.data} />}
    </>
  );
}

function TodaySection({ usage }: { usage: ReturnType<typeof useUsage> }) {
  return (
    <section aria-labelledby="usage-heading" className="flex flex-col gap-2">
      <h2 id="usage-heading" className="text-[11px] font-semibold tracking-[0.06em] text-text-3">
        USAGE TODAY
      </h2>
      <div className="flex flex-col gap-4 rounded-xl bg-raised p-4">
        {usage.data ? (
          <Meters usage={usage.data} />
        ) : usage.isError ? (
          <p role="alert" className="text-sm text-text-2">
            Couldn&apos;t load your usage.
          </p>
        ) : (
          <Skeleton className="h-24" />
        )}
      </div>
    </section>
  );
}
