import { expect, openWatch, test } from "./fixtures";

test("the watch page plays, jumps between lines and opens the grammar breakdown from the keyboard", async ({ page }) => {
  const play = await openWatch(page);
  await page.locator("body").click({ position: { x: 5, y: 5 } });

  await page.keyboard.press("Space");
  await expect(page.getByRole("button", { name: "Pause (Space)" })).toBeVisible();
  await page.keyboard.press("Space");
  await expect(play).toBeVisible();

  const transcript = page.getByRole("complementary", { name: "Transcript" });
  const current = transcript.locator('[aria-current="true"]');
  await page.keyboard.press("KeyD");
  await expect(current).toHaveCount(1);
  const first = await current.textContent();
  await page.keyboard.press("KeyD");
  await expect(current).not.toHaveText(first ?? "");
  await page.keyboard.press("KeyA");
  await expect(current).toHaveText(first ?? "");
  await page.keyboard.press("KeyS");
  await expect(current).toHaveText(first ?? "");

  await page.keyboard.press("KeyG");
  await expect(page.getByRole("group", { name: "Grammar of this line" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("group", { name: "Grammar of this line" })).toHaveCount(0);
});

test("search opens with Ctrl K, finds clips and opens one with the keyboard", async ({ page }) => {
  await page.goto("/dashboard/personal");
  await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
  await page.keyboard.press("Control+KeyK");
  const dialog = page.getByRole("dialog", { name: "Search your videos" });
  await expect(dialog).toBeVisible();
  await page.keyboard.type("Hafen");
  await expect(dialog.getByRole("listbox", { name: "Clips" }).getByRole("option").first()).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/watch\//);
});
