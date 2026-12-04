import { expect, openWatch, seriousViolations, test } from "./fixtures";

const PAGES: [string, string, string][] = [
  ["Library", "/dashboard/personal", "Main"],
  ["Vocabulary", "/dashboard/vocabulary", "Main"],
  ["Lists", "/dashboard/lists", "Main"],
  ["Review", "/dashboard/study", "Main"],
  ["Account", "/account", "Main"],
  ["Privacy", "/privacy", "Main"],
];

for (const [name, path, nav] of PAGES) {
  test(`${name} has no serious accessibility problems`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("navigation", { name: nav })).toBeVisible();
    await page.waitForLoadState("networkidle");
    expect(await seriousViolations(page)).toEqual([]);
  });
}

test("Watch has no serious accessibility problems", async ({ page }) => {
  await openWatch(page);
  await page.waitForLoadState("networkidle");
  expect(await seriousViolations(page)).toEqual([]);
});
