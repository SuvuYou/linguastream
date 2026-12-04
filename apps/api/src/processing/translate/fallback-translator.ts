import { MODEL_PRICES_MICRO_USD_PER_TOKEN } from "../../usage/usage-config";
import { TranslationAnswerError, TranslationProviderError, type TranslationRequest, type Translator } from "./translate";

export const DEFAULT_TRANSLATION_ENGINES = ["gemini-3.1-flash-lite", "gemini-3.5-flash"] as const;
export const ENGINE_COOLDOWN_MS = 10 * 60 * 1000;

export interface TranslationEngine {
  name: string;
  translate: Translator;
}

export interface FallbackOptions {
  cooldownMs?: number;
  now?: () => number;
  log?: (message: string) => void;
}

export function translationEngines(setting: string | undefined, log: (message: string) => void = () => {}): string[] {
  const names = (setting ?? "")
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean);
  const known = names.filter((name) => {
    if (name in MODEL_PRICES_MICRO_USD_PER_TOKEN) return true;
    log(`TRANSLATION_ENGINES: unknown engine "${name}" skipped`);
    return false;
  });
  return known.length ? [...new Set(known)] : [...DEFAULT_TRANSLATION_ENGINES];
}

function reasonOf(err: unknown) {
  if (err instanceof TranslationProviderError) return err.reason;
  if (err instanceof TranslationAnswerError) return `answer had ${err.received ?? "no"} of ${err.expected} lines`;
  return err instanceof Error ? err.name : typeof err;
}

export function fallbackTranslator(engines: readonly TranslationEngine[], options: FallbackOptions = {}): Translator {
  const cooldownMs = options.cooldownMs ?? ENGINE_COOLDOWN_MS;
  const now = options.now ?? Date.now;
  const log = options.log ?? (() => {});
  const coolingUntil = new Map<string, number>();

  return async (request: TranslationRequest) => {
    const ready = engines.filter((engine) => (coolingUntil.get(engine.name) ?? 0) <= now());
    const order = ready.length ? ready : engines;
    let providerError: TranslationProviderError | null = null;
    let anyRetryable = false;
    let wrong: TranslationAnswerError | null = null;

    for (const engine of order) {
      let attempt: TranslationRequest = request;
      for (let tries = 0; tries < 2; tries++) {
        try {
          return await engine.translate(attempt);
        } catch (err) {
          log(`translation engine ${engine.name} failed (${reasonOf(err)})`);
          if (err instanceof TranslationAnswerError) {
            wrong = err;
            attempt = { ...request, wrongAnswer: { received: err.received } };
            continue;
          }
          if (err instanceof TranslationProviderError) {
            providerError = err;
            anyRetryable ||= err.retryable;
            if (err.limited) coolingUntil.set(engine.name, now() + cooldownMs);
            break;
          }
          throw err;
        }
      }
    }

    if (wrong && !providerError) throw new TranslationAnswerError(wrong.expected, wrong.received, true);
    if (providerError) throw new TranslationProviderError(providerError.reason, anyRetryable, providerError.limited);
    throw new TranslationProviderError("no translation engine", false);
  };
}
