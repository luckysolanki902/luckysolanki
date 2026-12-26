import { expect, test } from "@playwright/test";

test.use({ javaScriptEnabled: false, reducedMotion: "reduce" });

test("case studies and comics have distinct, linked indexes without JavaScript", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/blog");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Technical comics.");
  await expect(page.locator("main a")).toHaveCount(3);
  await page.getByRole("link", { name: "Work", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Case studies.");
  await expect(page.getByRole("link", { name: "Blogs", exact: true })).toHaveAttribute("href", "/blog");
  await expect(page.getByRole("link", { name: "MaddyCustom" })).toHaveAttribute("href", "/work/maddycustom#brief");
  await page.getByRole("link", { name: "Blitzit" }).click();
  await expect(page.locator("#brief")).toBeInViewport();
  await page.locator('#brief a[href="#voice"]').first().click();
  await expect(page.locator("#voice")).toBeInViewport();
});

test("the full articles are readable when the comic controls cannot run", async ({ page }) => {
  for (const path of ["/stories/journey", "/stories/ai#article", "/work/blitzit"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.locator("main article")).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Comic pages" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /Full case study|Full text/ })).toHaveCount(0);
  }
});
