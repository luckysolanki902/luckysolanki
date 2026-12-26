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

test("the cursor leaves fading ink on headings and stays out of the arcade", async ({page}) => {
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.clock.install();
  await page.goto("/");
  await expect(page.locator("#playable-room")).toHaveAttribute("data-ready","true");
  await page.evaluate(() => document.fonts.ready);
  const heading = page.locator("#home h1 [data-shine]").first();
  await expect(heading).toBeVisible();
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 1600));
  const canvas = page.locator("#top > div > canvas").first();
  const ink = () => canvas.evaluate((el: HTMLCanvasElement) => {
    if (!el.width) return false;
    const pixels = el.getContext("2d")!.getImageData(0, 0, el.width, el.height).data;
    for (let i = 3; i < pixels.length; i += 4) if (pixels[i]) return true;
    return false;
  });
  const box = (await heading.boundingBox())!;
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + 15, y);
  await page.clock.runFor(32);
  await page.mouse.move(box.x + 110, y);
  await page.clock.runFor(32);
  expect(await ink()).toBe(true);
  expect(await heading.evaluate(el => el.style.getPropertyValue("--shine"))).toMatch(/px$/);
  const bounds = (await canvas.boundingBox())!;
  expect(bounds.x + bounds.width / 2).toBeCloseTo(box.x + 110, 0);
  await page.clock.runFor(620);
  expect(await ink()).toBe(false);
  await page.mouse.click(box.x + 110, y);
  await page.clock.runFor(64);
  expect(await ink()).toBe(true);
  const room = (await page.locator("#playable-room").boundingBox())!;
  await page.mouse.move(room.x + 75, room.y + 55);
  await expect(page.locator("#top > [data-visible]")).toHaveCount(0);
  expect(await ink()).toBe(false);
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.mouse.move(box.x + 100, y);
  await page.clock.runFor(64);
  expect(await ink()).toBe(false);
  await expect(canvas).toBeHidden();
});

test("the visual and reading order place GitHub after work and Background before comics", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const expected = [
    "home", "work", "github", ...(await page.locator("#reviews").count() ? ["reviews"] : []),
    "projects", "skills", "side-projects", "about", "blogs", "contact",
  ];
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 844 });
    const sections = await page.locator("#main-content > section").evaluateAll(nodes =>
      nodes.map(node => ({ id: node.id, top: node.getBoundingClientRect().top }))
    );
    expect(sections.map(section => section.id)).toEqual(expected);
    expect(sections.sort((a, b) => a.top - b.top).map(section => section.id)).toEqual(expected);
  }
});

test("Background stays still and has a single divider on each side", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const about = page.locator("#about");
  const heading = about.getByRole("heading", { name: "Games were the beginning." });
  for (const width of [1440, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await heading.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
    await expect(heading).toBeVisible();
    await expect(page.locator("#side-projects")).toHaveCSS("border-bottom-width", "0px");
    await expect(about).toHaveCSS("border-top-width", "1px");
    await expect(about).toHaveCSS("border-bottom-width", "0px");
    await expect(page.locator("#blogs")).toHaveCSS("border-top-width", "1px");
    await expect(page.locator("#blogs ol")).toHaveCSS("border-bottom-width", "0px");
    await expect(about).not.toHaveAttribute("data-enter", /.+/);
    await heading.locator("em").hover();
    expect(await about.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
    await expect(page.locator("#about canvas, #top > [data-visible]")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});
