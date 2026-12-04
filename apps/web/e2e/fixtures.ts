import AxeBuilder from "@axe-core/playwright";
import { test as base, expect, type Page } from "@playwright/test";
import { FAKE_IFRAME_API } from "./fake-youtube";

export const MOCK_VIDEO = "0190f3c2-7d1a-7c00-8a00-000000000001";

const EXPECTED_OUTSIDE = new Set(["i.ytimg.com"]);

export const test = base.extend<{ outside: string[] }>({
  outside: [
    async ({ context }, use) => {
    const unexpected: string[] = [];
    await context.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      if (url.hostname === "localhost" || url.protocol === "data:" || url.protocol === "blob:") return route.continue();
      if (url.hostname === "www.youtube.com" && url.pathname === "/iframe_api")
        return route.fulfill({ contentType: "text/javascript", body: FAKE_IFRAME_API });
      if (!EXPECTED_OUTSIDE.has(url.hostname)) unexpected.push(url.hostname);
      return route.abort();
    });
    await use(unexpected);
    expect(unexpected, "requests to outside hosts").toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

export async function openWatch(page: Page) {
  await page.goto(`/watch/${MOCK_VIDEO}`);
  const play = page.getByRole("button", { name: "Play (Space)" });
  await expect(play).toBeEnabled({ timeout: 30_000 });
  await expect(page.getByRole("complementary", { name: "Transcript" })).toBeVisible();
  return play;
}

export async function seriousViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .exclude("nextjs-portal")
    .analyze();
  const moderate = results.violations.filter((v) => v.impact === "moderate" || v.impact === "minor");
  if (moderate.length) console.log(`axe (${page.url()}): ${moderate.map((v) => `${v.id} ×${v.nodes.length}`).join(", ")}`);
  return results.violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .map((v) => `${v.impact} ${v.id}: ${v.help} (${v.helpUrl}) at ${v.nodes.map((n) => `${n.target.join(" ")} ${n.html.slice(0, 160)}`).join(" | ")}`);
}
