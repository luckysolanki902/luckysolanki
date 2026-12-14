import { test, expect } from "@playwright/test";

test("project loading, recovery and cached switching", async ({page}) => {
  let resume!: () => void;
  const gate = new Promise<void>(resolve => { resume = resolve; });
  await page.route("**/images/projects/autoremov.webp", async route => {
    await gate;
    await route.abort();
  });
  await page.goto("/", {waitUntil:"domcontentloaded"});
  const projects = page.locator("#projects");
  await projects.getByRole("button", {name:/AutoRemov/}).click();
  const loading = projects.getByRole("status", {name:/Loading AutoRemov/});
  await expect(loading).toBeVisible();
  await expect(loading.locator("svg")).toHaveCSS("animation-duration","1.35s");
  await loading.screenshot({path:"output/side/loading.png"});
  await page.emulateMedia({reducedMotion:"reduce"});
  await expect(loading.locator("svg")).toHaveCSS("animation-name","none");
  resume();
  await projects.getByRole("button",{name:/Retry preview/}).click();
  const image = projects.getByAltText("AutoRemov product interface");
  await expect(image).toHaveCSS("opacity","1");
  await projects.getByRole("button",{name:"Next project"}).click();
  await projects.getByRole("button",{name:"Previous project"}).click();
  await expect(image).toHaveCSS("opacity","1");
});

test("all side projects have real screenshots and keyboard navigation", async ({page}) => {
  await page.goto("/#side-projects");
  const section = page.locator("#side-projects");
  const cards = section.locator("article");
  await expect(cards).toHaveCount(9);
  await section.scrollIntoViewIfNeeded();
  for (const card of await cards.all()) {
    await expect(card.locator("img")).toHaveCSS("opacity","1");
    await expect.poll(() => card.locator("img").evaluate(img => img instanceof HTMLImageElement ? img.naturalWidth : 0)).toBeGreaterThan(300);
  }
  const search = section.getByRole("searchbox");
  await search.fill("rolebird");
  await expect(cards).toHaveCount(1);
  await expect(section.getByRole("link",{name:"Open Rolebird"})).toHaveAttribute("href","https://rolebird.app/");
  await search.clear();
  await section.screenshot({path:"output/side/gallery.png"});
  await section.getByRole("button",{name:"Games",exact:true}).click();
  await expect(cards).toHaveCount(3);
  const orbfall = section.getByRole("button",{name:"Orbfall",exact:true});
  await orbfall.focus();
  await page.keyboard.press("Enter");
  await expect(section.getByRole("button",{name:/Enlarge Orbfall/})).toHaveCount(4);
  const open = section.getByRole("button",{name:/Enlarge Orbfall sunset/});
  await open.click();
  const dialog = page.getByRole("dialog",{name:"Orbfall"});
  await expect(dialog).toBeVisible();
  await page.keyboard.press("ArrowLeft");
  await expect(dialog.getByAltText("Orbfall private room")).toHaveCSS("opacity","1");
  await dialog.getByRole("button",{name:"Next screenshot"}).click();
  await expect(dialog.getByAltText("Orbfall sunset arena")).toHaveCSS("opacity","1");
  await page.keyboard.press("Escape");
  await expect(open).toBeFocused();
  await section.getByRole("button",{name:"Tools",exact:true}).click();
  await expect(cards).toHaveCount(3);
  await section.getByRole("button",{name:"Apps",exact:true}).click();
  await expect(cards).toHaveCount(3);
});

test("phone previews fit the viewport", async ({page}) => {
  await page.setViewportSize({width:360,height:780});
  await page.goto("/#side-projects");
  const section = page.locator("#side-projects");
  await section.getByRole("button",{name:"Levelkin"}).click();
  await section.getByRole("button",{name:/Enlarge Levelkin habit/}).click();
  const dialog = page.getByRole("dialog",{name:"Levelkin"});
  await dialog.getByRole("button",{name:"Next screenshot"}).click();
  await expect(dialog.getByAltText("Levelkin check-in reward")).toHaveCSS("opacity","1");
  await page.screenshot({path:"output/side/phone.png"});
  await dialog.getByRole("button",{name:"Close preview"}).click();
  await expect(dialog).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});
