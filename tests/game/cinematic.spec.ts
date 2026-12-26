import { test, expect } from "@playwright/test";

test("the two-line headline fits between navigation and the playable room in both themes", async ({page}) => {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const title = page.getByRole("heading", {level: 1});
  const nav = page.getByRole("navigation", {name: "Portfolio navigation"});
  const room = page.locator("#home #playable-room");
  for (const [width,height] of [[1440,900], [795,820], [390,844], [320,740], [667,375]]) {
    await page.setViewportSize({width,height});
    await expect(title).toBeVisible();
    const box = (await title.boundingBox())!;
    const menu = (await nav.boundingBox())!;
    expect(menu.y + menu.height).toBeLessThan(box.y);
    expect(box.x + box.width).toBeLessThan(width);
    expect(box.y + box.height).toBeLessThan((await room.boundingBox())!.y);
    const lineHeight = await title.evaluate(el => parseFloat(getComputedStyle(el).lineHeight));
    expect(box.height / lineHeight).toBeCloseTo(2, 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.getByRole("button",{name:/Switch to .* mode/}).click();
  }
});

test("reduced motion disables parallax and leaves the entire portfolio visible", async ({page}) => {
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/");
  const home = page.locator("#home");
  const scene = home.locator("[data-camera]");
  await expect(home.locator("#playable-room")).toHaveAttribute("data-ready","true");
  const camera = () => scene.evaluate(el => getComputedStyle(el).transform);
  const initial = await camera();
  await home.locator("em").first().hover();
  await expect(home.locator("h1 em span").first()).toHaveCSS("transform","none");
  await expect(page.locator("#top > [data-visible]")).toHaveCount(0);
  await page.mouse.wheel(0,350);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  expect(await camera()).toEqual(initial);
  await expect(page.locator("#contact")).toHaveCSS("opacity","1");
});

test("type responds to the pointer and the camera settles for play", async ({page}) => {
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.goto("/");
  await expect(page.locator("#home #playable-room")).toHaveAttribute("data-ready","true");
  const phrase = page.locator("#home h1 em");
  const letter = phrase.locator("span").nth(2);
  const camera = page.locator("#home [data-camera]");
  const matrix = () => camera.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).toString());
  // The entrance moves the hit area until its reveal finishes.
  await expect(page.locator("#home h1 > span > span").first()).toHaveCSS("transform","none");
  await expect.poll(() => letter.evaluate(el => el.style.width)).toMatch(/em$/);
  await phrase.hover({position:{x:80,y:30}});
  await expect(letter).not.toHaveCSS("transform","none");
  await expect(page.locator("#top > [data-visible]")).toHaveCount(1);
  const idle = await matrix();
  await page.mouse.move(24, 30);
  await expect(letter).toHaveCSS("transform","none");
  await expect.poll(matrix).not.toEqual(idle);
  const beforeScroll = await camera.evaluate(el => el.getBoundingClientRect().width);
  await page.mouse.wheel(0,260);
  await expect.poll(() => camera.evaluate(el => el.getBoundingClientRect().width)).toBeGreaterThan(beforeScroll + 1);
  await page.getByLabel("Interactive room", {exact:true}).focus();
  await expect.poll(() => camera.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).e)).toBe(0);
  const play = await matrix();
  await page.mouse.move(1100, 140, {steps:10});
  expect(await matrix()).toEqual(play);
});
