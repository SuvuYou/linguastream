import { Inject, Injectable, Logger } from "@nestjs/common";
import { USAGE_FEATURES, type FeatureUsage, type UsageFeature } from "@linguastream/contracts";
import { CLOCK, type Clock } from "./spend-limiter";
import { DAY_KEY_TTL_SECONDS, MONTH_KEY_TTL_SECONDS, berlinDay, berlinMonth, usageKeys } from "./usage-config";
import { UsageStore } from "./usage-store";

function errorName(err: unknown): string {
  return err instanceof Error ? err.name : typeof err;
}

@Injectable()
export class UsageCounter {
  private readonly logger = new Logger(UsageCounter.name);

  constructor(
    @Inject(UsageStore) private readonly store: Pick<UsageStore, "add" | "getMany">,
    @Inject(CLOCK) private readonly now: Clock,
  ) {}

  async count(userId: string, feature: UsageFeature, amount = 1): Promise<void> {
    if (amount <= 0) return;
    const now = this.now();
    try {
      await Promise.all([
        this.store.add(usageKeys.feature(userId, feature, berlinDay(now)), amount, DAY_KEY_TTL_SECONDS),
        this.store.add(usageKeys.feature(userId, feature, berlinMonth(now)), amount, MONTH_KEY_TTL_SECONDS),
      ]);
    } catch (err) {
      this.logger.warn(`Usage of ${feature} not counted, usage store unavailable: ${errorName(err)}`);
    }
  }

  async read(userId: string): Promise<FeatureUsage[]> {
    const now = this.now();
    const day = berlinDay(now);
    const month = berlinMonth(now);
    const values = await this.store.getMany(
      USAGE_FEATURES.flatMap((feature) => [
        usageKeys.feature(userId, feature, day),
        usageKeys.feature(userId, feature, month),
      ]),
    );
    return USAGE_FEATURES.map((feature, i) => ({ feature, today: values[2 * i]!, month: values[2 * i + 1]! }));
  }
}
