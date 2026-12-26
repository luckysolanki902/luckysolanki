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
  // Let the initial preview hydrate before selecting a slide. The retry has a new query string.
  await expect(projects.getByAltText("Avana product interface")).toHaveCSS("opacity","1");
  await projects.getByRole("button", {name:"AutoRemov",exact:true}).click();
  await expect(projects.locator("h3")).toHaveText("AutoRemov");
  const loading = projects.getByRole("status", {name:/Loading AutoRemov/});
  await expect(loading).toBeVisible();
  await expect(loading.locator("span")).toHaveCSS("animation-duration","1s");
  await loading.screenshot({path:"output/side/loading.png"});
  await page.emulateMedia({reducedMotion:"reduce"});
  await expect(loading.locator("span")).toHaveCSS("animation-name","none");
  resume();
  await projects.getByRole("button",{name:/Retry preview/}).click();
  const image = projects.getByAltText("AutoRemov product interface");
  await expect(image).toHaveCSS("opacity","1");
  await projects.getByRole("button",{name:"Next project"}).click();
  await projects.getByRole("button",{name:"Previous project"}).click();
  await expect(image).toHaveCSS("opacity","1");
});

test("three featured previews expand to a searchable index and collapse without stale filters", async ({page}) => {
  await page.goto("/#side-projects");
  const section = page.locator("#side-projects");
  const toggle = section.locator('[aria-controls="project-list"]');
  const cards = section.locator("article");
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({width, height: 844});
    await expect(cards).toHaveCount(3);
    await expect(cards.getByRole("heading")).toHaveText(["Rolebird", "Switchboard AI", "Orbfall"]);
    await expect(section.getByRole("searchbox")).toBeHidden();
    await expect(toggle).toHaveAttribute("aria-expanded","false");
    await section.getByRole("button", {name:"Rolebird", exact:true}).click();
    await expect(page.getByRole("dialog", {name:"Rolebird"})).toBeVisible();
    await page.keyboard.press("Escape");
    const last = (await cards.last().boundingBox())!;
    const button = (await toggle.boundingBox())!;
    expect(button.y).toBeGreaterThan(last.y + last.height);
    expect(Math.abs(button.x + button.width / 2 - width / 2)).toBeLessThan(2);
    await toggle.press("Enter");
    await expect(toggle).toHaveAttribute("aria-expanded","true");
    await expect(cards).toHaveCount(12);
    await section.getByRole("button", {name:"Tools", exact:true}).click();
    await section.getByRole("searchbox").fill("CmdJet");
    await expect(cards).toHaveCount(1);
    await section.getByRole("button", {name:"Show fewer"}).click();
    await expect(toggle).toBeFocused();
    await expect(cards).toHaveCount(3);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});

test("the project index groups games, apps and tools and finds Ghostplay by name", async ({page}) => {
  const downloads = Array.from({ length: 365 }, (_, day) =>
    day === 250 ? 82 : day % 7 >= 5 ? 1 : 3 + day % 6
  );
  await page.route("**/api/webpilot-downloads", route => route.fulfill({
    json: { start: "2025-05-12", end: "2026-05-11", downloads },
  }));
  await page.goto("/#side-projects");
  await page.getByRole("button", {name:"Show all 12 projects"}).click();
  const section = page.locator("#side-projects");
  const cards = section.locator("article");
  await expect(cards).toHaveCount(12);
  for (const category of ["Games", "Apps", "Tools"]) {
    await expect(section.getByRole("heading",{name:category,exact:true})).toBeVisible();
  }
  const search = section.getByRole("searchbox");
  await search.fill("ghostplay");
  await expect(cards).toHaveCount(1);
  await expect(section.getByRole("link",{name:"Open Ghostplay"})).toHaveAttribute("href","https://ghostplay.luckysolanki.com/");
  await search.fill("rolebird");
  await expect(section.getByRole("link",{name:"Open Rolebird"})).toHaveAttribute("href","https://rolebird.app/");
  await search.clear();
  await section.getByRole("button",{name:"Tools",exact:true}).click();
  await expect(cards).toHaveCount(5);
  await expect(section.getByRole("link",{name:"Open CmdJet"})).toHaveAttribute("href","https://github.com/luckysolanki902/cmdjet");
  const webpilot = section.locator("article#webpilot-cli");
  await webpilot.scrollIntoViewIfNeeded();
  const figure = webpilot.getByRole("figure");
  const total = downloads.reduce((sum, count) => sum + count, 0);
  await expect(figure).toContainText(total.toLocaleString("en-US"));
  await expect(figure).toContainText(/through May 11, 2026/i);
  const chart = figure.getByRole("img", { name: /weekly.*downloads/i });
  await expect(chart).toBeVisible();
  await expect(chart.locator('path[fill="none"]')).toHaveAttribute("d", /^M.+L/);
  const weeks = figure.getByRole("slider", {name: /weekly npm downloads/i});
  await weeks.press("Home");
  await expect(weeks).toHaveAttribute("aria-valuetext", /May 12, 2025.*3 downloads$/);
  await weeks.press("End");
  const lastWeek = downloads.slice(-7).reduce((sum, count) => sum + count, 0);
  await expect(weeks).toHaveAttribute("aria-valuetext", new RegExp(`${lastWeek} downloads$`));
  await search.fill("decko");
  await section.getByText("Clear filters").click();
  await section.getByRole("button",{name:"Apps",exact:true}).click();
  await expect(cards).toHaveCount(4);
  await expect(section.getByRole("link",{name:"Open Decko"})).toHaveAttribute("href","https://decko.vercel.app/");
});

test("webpilot keeps its install command available when npm statistics fail", async ({page}) => {
  await page.route("**/api/webpilot-downloads", route => route.fulfill({
    status: 503, json: { unavailable: true },
  }));
  await page.addInitScript(() => {
    let clipboard = "";
    Object.defineProperty(navigator, "clipboard", { value: {
      writeText: async (text: string) => { clipboard = text; },
      readText: async () => clipboard,
    } });
  });
  await page.goto("/#side-projects");
  await page.getByRole("button", {name:"Show all 12 projects"}).click();
  const webpilot = page.locator("article#webpilot-cli");
  await webpilot.scrollIntoViewIfNeeded();
  await expect(webpilot).toContainText(/unavailable/i);
  await expect(webpilot.locator("figure")).not.toContainText(/\d/);
  await expect(webpilot.locator("figure img, figure svg[role=img]")).toHaveCount(0);
  await webpilot.getByRole("button", {name:"Copy install command"}).click();
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe("npm i webpilot-cli");
});

test("screenshot gallery wraps and returns keyboard focus", async ({page}) => {
  await page.goto("/#side-projects");
  await page.getByRole("button", {name:"Show all 12 projects"}).click();
  const section = page.locator("#side-projects");
  await section.getByRole("button",{name:"Games",exact:true}).click();
  await expect(section.locator("article")).toHaveCount(3);
  const orbfall = section.getByRole("button",{name:"Orbfall",exact:true});
  await expect(orbfall.getByAltText("Orbfall title screen")).toHaveCSS("opacity","1");
  await orbfall.press("Enter");
  const dialog = page.getByRole("dialog",{name:"Orbfall"});
  await expect(dialog).toBeVisible();
  await expect(dialog.getByAltText("Orbfall title screen")).toHaveCSS("opacity","1");
  await page.keyboard.press("ArrowLeft");
  await expect(dialog.getByAltText("Orbfall practice map and difficulty selection")).toHaveCSS("opacity","1");
  await dialog.getByRole("button",{name:"Next screenshot"}).click();
  await expect(dialog.getByAltText("Orbfall title screen")).toHaveCSS("opacity","1");
  await dialog.getByRole("button",{name:"Next screenshot"}).click();
  await expect(dialog.getByAltText("Orbfall jetpack flight at Whiteout Ridge")).toHaveCSS("opacity","1");
  await page.keyboard.press("Escape");
  await expect(orbfall).toBeFocused();
});

test("Sleep Right Now opens on the shutdown warning and keeps the snooze screen second", async ({page}) => {
  await page.goto("/#side-projects");
  await page.getByRole("button", {name:"Show all 12 projects"}).click();
  const card = page.getByRole("button", {name:"Sleep Right Now", exact:true});
  const warning = /Shutting Down Now.*0:30/;
  await expect(card.getByAltText(warning)).toHaveCSS("opacity", "1");
  await card.press("Enter");
  const dialog = page.getByRole("dialog", {name:"Sleep Right Now"});
  await expect(dialog.getByAltText(warning)).toHaveAttribute("src", /\/images\/side-projects\/sleep-shutdown\.webp$/);
  await expect(dialog.getByAltText(warning)).toHaveCSS("opacity", "1");
  await dialog.getByRole("button", {name:"Next screenshot"}).click();
  await expect(dialog.getByAltText(/two snoozes remaining/)).toHaveCSS("opacity", "1");
});

test("phone previews fit the viewport", async ({page}) => {
  await page.setViewportSize({width:360,height:780});
  await page.goto("/#side-projects");
  await page.getByRole("button", {name:"Show all 12 projects"}).click();
  const section = page.locator("#side-projects");
  await section.getByRole("button",{name:"Levelkin"}).click();
  const dialog = page.getByRole("dialog",{name:"Levelkin"});
  await dialog.getByRole("button",{name:"Next screenshot"}).click();
  await expect(dialog.getByAltText("Levelkin check-in reward")).toHaveCSS("opacity","1");
  await page.screenshot({path:"output/side/phone.png"});
  await dialog.getByRole("button",{name:"Close preview"}).click();
  await expect(dialog).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});
