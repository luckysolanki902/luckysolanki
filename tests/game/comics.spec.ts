import { expect, test } from "@playwright/test";

const routes = ["/stories/journey", "/work/blitzit", "/stories/ai"];

test("the homepage and reader show the December 2025 story first with a month-only date", async ({page}) => {
  await page.goto("/#blogs");
  const shelf = page.locator("#blogs");
  await expect(shelf.getByRole("link")).toHaveCount(3);
  await expect(shelf.locator("time")).toHaveText(["December 2025", "8 Jul 2026", "3 Mar 2026"]);
  await expect(shelf.locator("time").first()).toHaveAttribute("datetime", "2025-12");
  expect(await shelf.locator("a").evaluateAll(list => list.map(el => el.getAttribute("href")))).toEqual(routes);
  await expect(page.getByRole("link", {name: /all notes|all blogs/i})).toHaveCount(0);
  await shelf.getByRole("link").first().click();
  await expect(page).toHaveURL(/\/stories\/journey$/);
  await expect(page.getByRole("heading", {name:/How I got into software/})).toBeVisible();
  await expect(page.locator("#comic time")).toHaveText("December 2025");
  await expect(page.locator("#comic time")).toHaveAttribute("datetime", "2025-12");
});

test("the homepage comic list keeps all three dates and titles together on a small phone", async ({page}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#blogs");
  const list = page.locator("#blogs ol");
  await list.scrollIntoViewIfNeeded();
  await expect(list.locator("time")).toHaveCount(3);
  await expect(list.getByRole("heading")).toHaveText([
    "How I got into software", "Building the backend at Blitzit", "Working with AI",
  ]);
  await expect(list).toBeInViewport({ ratio: 1 });
  expect(await list.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test("each spread turns in both directions, with lettering and a working full-text view", async ({page}) => {
  await page.setViewportSize({width: 1426, height: 810});
  await page.goto(routes[0]);
  for (const [index, path] of routes.entries()) {
    await expect(page).toHaveURL(new RegExp(path + "$"));
    const status = page.getByRole("status");
    const frames = page.locator('[data-state="current"] [data-art]');
    const checkSpread = async () => {
      const images = frames.locator("img");
      await expect(images).toHaveCount(6);
      await expect.poll(() => images.evaluateAll(items => items.every(item =>
        item instanceof HTMLImageElement && item.complete && item.naturalWidth > 0
      ))).toBe(true);
    };
    await expect(frames).toHaveCount(6);
    await expect(status).toHaveText("1–2 / 6");
    await checkSpread();
    await expect(page.getByRole("button", {name:"Previous page"})).toBeDisabled();
    await page.getByRole("button", {name:"Next page"}).click();
    await expect(status).toHaveText("3–4 / 6");
    await expect(page.locator('[data-state="previous"]')).toHaveCount(0);
    await expect(page.locator('[data-page="3"]')).toBeVisible();
    await checkSpread();
    await page.keyboard.press("ArrowLeft");
    await expect(status).toHaveText("1–2 / 6");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(status).toHaveText("5–6 / 6");
    await checkSpread();
    await expect(page.locator('[data-state="previous"]')).toHaveCount(0);
    await expect(frames).toHaveCount(6);
    await page.getByRole("link", {name:/Full case study|Full text/}).click();
    await expect(page.locator("main article")).toBeVisible();
    await expect(status).toHaveCount(0);
    await page.getByRole("link", {name:"Read comic"}).click();
    await expect(status).toHaveText("5–6 / 6");
    await page.getByRole("link", {name: index === 2 ? "First issue" : "Next issue"}).click();
  }
  await expect(page).toHaveURL(/\/stories\/journey$/);
});

test("case study anchors from work open the right section", async ({page}) => {
  await page.goto("/work/blitzit#brief");
  await expect(page.locator("#brief")).toBeInViewport();
  await page.locator('#brief a[href="#voice"]').first().click();
  await expect(page.locator("#voice")).toBeInViewport();
  await page.goto("/stories/maddycustom");
  await expect(page).toHaveURL(/\/stories\/journey$/);
});

test("phone swipes turn one page and the fold respects reduced motion", async ({page}) => {
  await page.setViewportSize({width:320,height:740});
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto(routes[0]);
  const current = page.locator('[data-state="current"]');
  await expect(current).toHaveCount(1);
  await current.dispatchEvent("touchstart", {touches:[{identifier:1,clientX:225,clientY:210}]});
  await current.dispatchEvent("touchend", {changedTouches:[{identifier:1,clientX:54,clientY:215}]});
  await expect(page.getByRole("status")).toHaveText("2 / 6");
  await expect(current).toHaveCSS("animation-name","none");
  await page.setViewportSize({width:1000,height:800});
  await expect(page.getByRole("status")).toHaveText("1–2 / 6");
  await page.setViewportSize({width:320,height:740});
  await expect(current).toHaveCount(1);
  await expect(current).toHaveAttribute("data-page","2");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
