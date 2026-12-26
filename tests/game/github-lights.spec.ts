import { test, expect } from "@playwright/test";

const days = Array.from({length: 365}, (_, i) => ({
  date: new Date(Date.UTC(2025, 0, i + 1)).toISOString().slice(0, 10),
  level: i % 5,
  count: i === 197 ? 1234 : i % 5,
}));
const total = days.reduce((sum, d) => sum + d.count, 0);

test.beforeEach(async ({page}) => {
  await page.route("**/api/github-activity", route => route.fulfill({json: {days, total}}));
});

test("activity fits below experience with space on both sides of the calendar", async ({page}) => {
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/#work");
  const section = page.locator("#github");
  const calendar = section.getByRole("group");
  await expect(calendar).toBeVisible();
  await expect(page.locator("#work details").last().locator("..")).toHaveCSS("border-bottom-width", "0px");
  await expect(section).toHaveCSS("border-top-width", "0px");
  await expect(page.locator("#side-projects")).toHaveCSS("border-top-width", "0px");
  for (const width of [1470, 1024, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    const box = (await section.boundingBox())!;
    const title = (await section.getByRole("heading").boundingBox())!;
    const grid = (await calendar.boundingBox())!;
    const link = (await section.getByRole("link").boundingBox())!;
    const padding = width > 1024 ? 60 : 40;
    expect(Math.min(title.y, grid.y) - box.y).toBeGreaterThanOrEqual(padding);
    expect(box.y + box.height - (link.y + link.height)).toBeGreaterThanOrEqual(padding);
    if (width > 1024) expect(title.x + title.width).toBeLessThan(grid.x);
    else expect(title.y + title.height).toBeLessThan(grid.y);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});

test("the GitHub trail reveals each day, clears the canvas and replays on re-entry", async ({page}) => {
  await page.clock.install();
  await page.emulateMedia({reducedMotion: "no-preference"});
  await page.goto("/");
  const grid = page.getByRole("group", {name: /contributions over the last year/});
  const cells = grid.locator("[data-level]");
  const pending = grid.locator("button[data-pending]");
  const canvas = page.locator("#github canvas");
  const enter = async () => {
    await grid.evaluate(el => el.scrollIntoView({block:"center", behavior:"instant"}));
    await expect(grid).toHaveAttribute("data-lit", "true");
    await expect(pending).toHaveCount(days.length);
  };
  const colors = () => cells.evaluateAll(items => items.map(item => getComputedStyle(item).backgroundColor));
  const geometry = () => cells.evaluateAll(items => items.map(el => {
    const {x, y, width, height} = el.getBoundingClientRect();
    const grid = el.parentElement!.getBoundingClientRect();
    return {x: x - grid.x, y: y - grid.y, width, height};
  }));
  await expect(cells).toHaveCount(days.length);
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 1000));
  const before = await geometry();
  expect(new Set(before.map(cell => cell.x)).size).toBe(53);
  expect(new Set(before.map(cell => cell.y)).size).toBe(7);
  expect(before.every(cell => Math.abs(cell.height - cell.width) < 1)).toBe(true);
  const dark = await colors();
  expect(new Set(dark).size).toBe(1);
  await enter();
  await page.clock.runFor(1500);
  await expect(cells.first()).not.toHaveAttribute("data-pending");
  await expect(cells.last()).toHaveAttribute("data-pending");
  expect(await canvas.evaluate((el: HTMLCanvasElement) => {
    const pixels = el.getContext("2d")!.getImageData(0, 0, el.width, el.height);
    return pixels.data.some(value => value > 0);
  })).toBe(true);
  const middle = await colors();
  expect(middle[1]).not.toBe(dark[1]);
  expect(middle.at(-1)).toBe(dark.at(-1));
  await page.clock.runFor(2100);
  await expect(pending).toHaveCount(0);
  await expect(canvas).toHaveAttribute("width", "0");
  const settled = await colors();
  expect(await geometry()).toEqual(before);
  const palette = new Map(days.map((day, i) => [day.level, settled[i]]));
  expect(new Set(palette.values()).size).toBe(5);
  expect(settled).toEqual(days.map(day => palette.get(day.level)));
  await expect(cells.first()).toHaveAccessibleName("2025-01-01: 0 contributions");
  await expect(grid.locator("[data-level][title]")).toHaveCount(0);
  await page.evaluate(() => window.scrollTo({top: 0, behavior: "instant"}));
  await expect(grid).not.toHaveAttribute("data-lit", "true");
  expect(await colors()).toEqual(dark);
  await enter();
  await page.clock.runFor(3600);
  expect(await colors()).toEqual(settled);
});

test("hover previews one day, click pins it, and Escape or an outside click dismisses it", async ({page}) => {
  await page.goto("/#github");
  const section = page.locator("#github");
  const day = section.locator("button[data-level]").nth(197);
  const heading = section.getByRole("heading");

  const tip = page.getByRole("tooltip");
  const summary = `${total.toLocaleString("en-US")} contributions in the last year`;
  await expect(heading).toHaveText(summary);
  await day.hover();
  await expect(tip).toBeVisible();
  await expect(tip).toContainText("Jul 17, 2025");
  await expect(tip).toContainText(/1,234\s*contributions/i);
  await expect(section.locator("[aria-pressed=true]")).toHaveCount(0);
  // The popover sits next to the square, away from the annual caption.
  const cell = (await day.boundingBox())!;
  const bubble = (await tip.boundingBox())!;
  expect(cell.x + cell.width / 2).toBeGreaterThan(bubble.x);
  expect(cell.x + cell.width / 2).toBeLessThan(bubble.x + bubble.width);
  expect(Math.abs(bubble.y + bubble.height / 2 - cell.y - cell.height / 2)).toBeLessThan(bubble.height / 2 + 48);
  await heading.hover();
  await expect(tip).toBeHidden();
  await day.click();
  await heading.hover();
  await expect(day).toHaveAttribute("aria-pressed", "true");
  await expect(tip).toContainText("Jul 17, 2025");
  await expect(heading).toHaveText(summary);
  await page.keyboard.press("Escape");
  await expect(tip).toBeHidden();
  await expect(day).toHaveAttribute("aria-pressed", "false");
  await day.click();
  await day.click();
  await heading.hover();
  await expect(tip).toBeHidden();
  await expect(day).toHaveAttribute("aria-pressed", "false");
  await day.click();
  await heading.click();
  await expect(tip).toBeHidden();
  await expect(day).toHaveAttribute("aria-pressed", "false");
});

test.describe("touch input", () => {
  test.use({ hasTouch: true, viewport: {width: 320, height: 740} });
  test("tapping the first and last days keeps the popover inside the phone screen", async ({page}) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/#github");
    const cells = page.locator("#github button[data-level]");
    const tip = page.getByRole("tooltip");
    for (const [cell, date] of [[cells.first(), "Jan 1, 2025"], [cells.last(), "Dec 31, 2025"]] as const) {
      await cell.tap();
      await expect(cell).toHaveAttribute("aria-pressed", "true");
      await expect(tip).toContainText(date);
      await expect(tip).toBeInViewport({ratio: 1});
      await page.locator("#github h2").tap();
      await expect(tip).toBeHidden();
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
});

test("reduced motion shows the finished grid immediately on a phone", async ({page}) => {
  await page.setViewportSize({width: 320, height: 740});
  await page.emulateMedia({reducedMotion: "reduce"});
  await page.goto("/#github");
  const cells = page.locator("#github [data-level]");
  await expect(cells).toHaveCount(days.length);
  await cells.last().scrollIntoViewIfNeeded();
  await expect(cells.last()).toBeInViewport();
  await expect(page.locator("#github [data-pending]")).toHaveCount(0);
  const palette = await cells.evaluateAll(items => items.map(el => getComputedStyle(el).backgroundColor));
  expect(new Set(palette).size).toBe(5);
  expect(await cells.evaluateAll(items => items.some(el => el.getAnimations().length))).toBe(false);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});

test("a leap year beginning on Saturday keeps both partial weeks in the grid", async ({page}) => {
  const leap = Array.from({length: 366}, (_, i) => ({
    date: new Date(Date.UTC(2028, 0, i + 1)).toISOString().slice(0, 10),
    level: 1, count: 1,
  }));
  await page.route("**/api/github-activity", route => route.fulfill({json: {days: leap, total: 366}}));
  await page.goto("/#github");
  const cells = page.locator("#github [data-level]");
  await expect(cells).toHaveCount(366);
  const geometry = await cells.evaluateAll(items => items.map(el => {
    const rect = el.getBoundingClientRect();
    const block = el.parentElement!.getBoundingClientRect();
    return {x: rect.left, y: rect.top, inBounds: rect.right <= block.right + 1 && rect.bottom <= block.bottom + 1};
  }));
  expect(geometry.every(c => c.inBounds)).toBe(true);
  expect(new Set(geometry.map(c => c.x)).size).toBe(54);
  expect(geometry[0].y).toBeGreaterThan(geometry[1].y);
  expect(geometry[365].y).toBeLessThan(geometry[364].y);
  await cells.first().press("ArrowDown");
  await expect(cells.nth(1)).toBeFocused();
  const tip = page.getByRole("tooltip");
  await expect(tip).toContainText("Jan 2, 2028");
  await expect(tip.getByText("1 contribution", { exact: true })).toBeVisible();
  await page.keyboard.press("Space");
  await expect(cells.nth(1)).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(tip).toBeHidden();
  await expect(cells.nth(1)).toBeFocused();
});
