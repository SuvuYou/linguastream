import { DEFAULT_TRANSLATION_ENGINES, fallbackTranslator, translationEngines, type TranslationEngine } from "./fallback-translator";
import { TranslationAnswerError, TranslationProviderError, type TranslationRequest } from "./translate";

const REQUEST: TranslationRequest = { lines: ["a", "b"], before: [], after: [], sourceLanguage: "de", targetLanguage: "en" };
const ok = (name: string) => ({ translations: [`${name}-a`, `${name}-b`], costMicroUsd: 1 });

function engine(name: string, ...results: (Error | "ok")[]): TranslationEngine & { calls: TranslationRequest[] } {
  const calls: TranslationRequest[] = [];
  return {
    name,
    calls,
    translate: vi.fn(async (request: TranslationRequest) => {
      calls.push(request);
      const next = results.length > 1 ? results.shift()! : results[0]!;
      if (next === "ok") return ok(name);
      throw next;
    }),
  };
}

const limited = () => new TranslationProviderError("model 429", true, true);
const down = () => new TranslationProviderError("model 503", true);
const wrong = () => new TranslationAnswerError(2, 1);

describe("fallback translator", () => {
  it("uses the first engine that answers, in order", async () => {
    const first = engine("one", "ok");
    const second = engine("two", "ok");
    await expect(fallbackTranslator([first, second])(REQUEST)).resolves.toEqual(ok("one"));
    expect(second.calls).toHaveLength(0);
  });

  it("moves to the next engine on a provider error and logs it without line text", async () => {
    const log = vi.fn();
    const first = engine("one", down());
    const second = engine("two", "ok");
    await expect(fallbackTranslator([first, second], { log })(REQUEST)).resolves.toEqual(ok("two"));
    expect(log).toHaveBeenCalledWith("translation engine one failed (model 503)");
  });

  it("asks the same engine again after a wrong line count, then the next engine", async () => {
    const first = engine("one", wrong(), wrong());
    const second = engine("two", "ok");
    await expect(fallbackTranslator([first, second])(REQUEST)).resolves.toEqual(ok("two"));
    expect(first.calls).toHaveLength(2);
    expect(first.calls[1]!.wrongAnswer).toEqual({ received: 1 });
    const retried = engine("one", wrong(), "ok");
    await expect(fallbackTranslator([retried, engine("two", "ok")])(REQUEST)).resolves.toEqual(ok("one"));
  });

  it("gives up with an exhausted answer error when every engine answers wrongly", async () => {
    const error = await fallbackTranslator([engine("one", wrong()), engine("two", wrong())])(REQUEST).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(TranslationAnswerError);
    expect(error).toMatchObject({ expected: 2, received: 1, exhausted: true });
  });

  it("throws the provider error when every engine fails, retryable if any was", async () => {
    const fatal = new TranslationProviderError("model 400", false);
    const error = await fallbackTranslator([engine("one", down()), engine("two", fatal)])(REQUEST).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(TranslationProviderError);
    expect(error).toMatchObject({ reason: "model 400", retryable: true });
    const none = await fallbackTranslator([engine("one", fatal)])(REQUEST).catch((e: unknown) => e);
    expect(none).toMatchObject({ retryable: false });
  });

  it("skips a rate-limited engine for the cooldown, then tries it again", async () => {
    let clock = 0;
    const first = engine("one", limited(), "ok");
    const second = engine("two", "ok");
    const translate = fallbackTranslator([first, second], { cooldownMs: 600_000, now: () => clock });
    await expect(translate(REQUEST)).resolves.toEqual(ok("two"));
    clock = 599_999;
    await expect(translate(REQUEST)).resolves.toEqual(ok("two"));
    expect(first.calls).toHaveLength(1);
    clock = 600_000;
    await expect(translate(REQUEST)).resolves.toEqual(ok("one"));
  });

  it("tries the engines anyway when all are cooling down", async () => {
    const first = engine("one", limited(), "ok");
    const second = engine("two", limited(), "ok");
    const translate = fallbackTranslator([first, second], { now: () => 0 });
    await expect(translate(REQUEST)).rejects.toMatchObject({ limited: true });
    await expect(translate(REQUEST)).resolves.toEqual(ok("one"));
  });

  it("passes other errors through untouched", async () => {
    const boom = new TypeError("boom");
    await expect(fallbackTranslator([engine("one", boom), engine("two", "ok")])(REQUEST)).rejects.toBe(boom);
  });
});

describe("translation engine setting", () => {
  it("reads the order, drops unknown names and duplicates, and falls back to the default", () => {
    const log = vi.fn();
    expect(translationEngines("gemini-3.5-flash, gemini-3.1-flash-lite")).toEqual(["gemini-3.5-flash", "gemini-3.1-flash-lite"]);
    expect(translationEngines("gemini-3.5-flash,deepl,gemini-3.5-flash", log)).toEqual(["gemini-3.5-flash"]);
    expect(log).toHaveBeenCalledWith('TRANSLATION_ENGINES: unknown engine "deepl" skipped');
    expect(translationEngines(undefined)).toEqual([...DEFAULT_TRANSLATION_ENGINES]);
    expect(translationEngines(" , ")).toEqual([...DEFAULT_TRANSLATION_ENGINES]);
    expect(translationEngines("nope")).toEqual([...DEFAULT_TRANSLATION_ENGINES]);
  });
});
