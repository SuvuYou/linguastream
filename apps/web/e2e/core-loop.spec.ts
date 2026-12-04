import { expect, openWatch, test } from "./fixtures";

test("library → watch → look up → save → vocabulary → review", async ({ page }) => {
  await page.goto("/dashboard/personal");
  await page.getByRole("link", { name: /Ein Tag in Hamburg/ }).first().click();
  await expect(page).toHaveURL(/\/watch\//);
  await openWatch(page);

  const transcript = page.getByRole("complementary", { name: "Transcript" });
  await transcript.getByText("Wir fangen am Hafen an", { exact: false }).first().click();
  await page.locator("[data-subtitle-lines] [data-word]", { hasText: /^Hafen$/ }).first().click();

  const popup = page.getByRole("dialog", { name: "Word: Hafen" });
  await expect(popup).toBeVisible();
  await expect(popup.getByText("harbour", { exact: false }).first()).toBeVisible();
  await popup.getByRole("button", { name: "Save word" }).click();
  await expect(popup.getByText("Saved from this line")).toBeVisible();

  await page.goto("/dashboard/vocabulary");
  await expect(page.getByRole("list", { name: "Words" }).getByText("Hafen", { exact: true }).first()).toBeVisible();

  await page.goto("/dashboard/study");
  const done = page.getByRole("heading", { name: "Session done" });
  for (let card = 0; card < 10 && !(await done.isVisible()); card++) {
    await page.getByRole("button", { name: /Show answer/ }).click();
    await page.getByRole("button", { name: /^Good/ }).click();
    await page.waitForTimeout(150);
  }
  await expect(done).toBeVisible();
  await expect(page.getByText("cards reviewed")).toBeVisible();
});
