import { test, expect } from "@playwright/test";

const reports = {
  "webpilot-cli": { start: "2026-04-06", end: "2026-12-28", downloads: [350, ...Array(266).fill(3)] },
  cmdjet: { start: "2026-12-25", end: "2026-12-28", downloads: [454, 5, 4, 1] },
  "petal-workspace": { start: "2026-12-26", end: "2026-12-28", downloads: [11, 0, 4] },
};

test.beforeEach(async ({page}) => {
  await page.route("**/api/npm-downloads", route => route.fulfill({ json: reports }));
});

test("project loading, recovery and cached switching", async ({page}) => {
  let resume!: () => void;
  const gate = new Promise<void>(resolve => { resume = resolve; });
  await page.route("**/images/projects/autoremov.webp", async route => {
    await gate;
    await route.abort();
  });
  await page.goto("/", {waitUntil:"domcontentloaded"});
  const projects = page.locator("#projects");
  await projects.scrollIntoViewIfNeeded();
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
  const toggle = section.getByRole("button", {name:/^Show (all 12 projects|fewer)$/});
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
  await search.fill("petal-workspace");
  await expect(cards).toHaveCount(1);
  await section.getByRole("button", {name:"Petal", exact:true}).click();
  await expect(page.getByRole("dialog", {name:"Petal"})).toBeVisible();
  await page.keyboard.press("Escape");
  await search.fill("decko");
  await section.getByText("Clear filters").click();
  await section.getByRole("button",{name:"Apps",exact:true}).click();
  await expect(cards).toHaveCount(4);
  await expect(section.getByRole("link",{name:"Open Decko"})).toHaveAttribute("href","https://decko.vercel.app/");
});

test("npm summaries open the matching chart and reuse each package's launch history", async ({page}) => {
  let requests = 0;
  page.on("request", request => { if (request.url().endsWith("/api/npm-downloads")) requests++; });
  await page.goto("/#side-projects");
  const peak = page.locator("#home").getByRole("link", {name:/npm downloads in one week/i});
  await expect(peak).toHaveAttribute("href", "#side-projects");
  await expect(peak).toHaveText(/500 npm downloads in one week.*Dec 22.*28, 2026/);
  const section = page.locator("#side-projects");
  const summary = section.getByRole("group", {name:"npm downloads", exact:true});
  const totals = { "webpilot-cli": "1,148", cmdjet: "464", "petal-workspace": "15" };
  await expect(summary.getByRole("button")).toHaveCount(3);
  for (const [name, total] of Object.entries(totals)) {
    await expect(summary.getByRole("button", {name:new RegExp(name, "i")})).toContainText(total);
  }
  const initialRequests = requests;
  await summary.getByRole("button", {name:/cmdjet/i}).click();
  await expect(section.getByRole("button", {name:"Tools", exact:true})).toHaveAttribute("aria-pressed", "true");
  await expect(section.locator("article#cmdjet")).toBeFocused();
  await expect(section).not.toContainText("365 days");
  for (const [name, total] of Object.entries(totals)) {
    const figure = section.locator(`article#${name} figure`);
    await expect(figure).toContainText(total);
    await expect(figure.getByRole("img", {name:name === "webpilot-cli" ? /weekly/i : /daily/i})).toBeVisible();
  }
  const webpilot = section.locator("#webpilot-cli figure");
  await expect(webpilot).toContainText(/Apr 6.*Dec 28, 2026/);
  await expect(webpilot.locator('path[fill="none"]')).toHaveAttribute("d", /^M.+L/);
  const weeks = webpilot.getByRole("slider", {name:/weekly/i});
  await weeks.press("Home");
  await expect(weeks).toHaveAttribute("aria-valuetext", /Apr 6, 2026.*350 downloads$/);
  await weeks.press("End");
  await expect(weeks).toHaveAttribute("aria-valuetext", /21 downloads$/);
  await webpilot.getByRole("button", {name:"Daily", exact:true}).click();
  await expect(webpilot.getByRole("slider", {name:/daily/i})).toHaveAttribute("aria-valuetext", /Dec 28, 2026.*3 downloads$/);
  await expect(webpilot.locator("strong")).toHaveText(totals["webpilot-cli"]);
  const days = section.locator("#cmdjet").getByRole("slider", {name:/daily/i});
  await days.press("Home");
  await expect(days).toHaveAttribute("aria-valuetext", /Dec 25, 2026.*454 downloads$/);
  await days.press("End");
  await expect(days).toHaveAttribute("aria-valuetext", /Dec 28, 2026.*1 download$/);
  await section.getByRole("button", {name:"Show fewer"}).click();
  await expect(summary.getByRole("button", {name:/cmdjet/i})).toContainText("464");
  expect(requests).toBe(initialRequests);
});

test("the hero keeps the strongest seven days dated when the launch spike passes", async ({page}) => {
  await page.route("**/api/npm-downloads", route => route.fulfill({json:{
    "webpilot-cli": { start:"2026-12-16", end:"2026-12-25", downloads:[700, 2, 4, 8, 7, 1, 3, 1, 0, 0] },
    cmdjet: { start:"2026-12-25", end:"2026-12-25", downloads:[454] },
    "petal-workspace": null,
  }}));
  await page.goto("/");
  const link = page.locator("#home").getByRole("link", {name:/npm downloads/i});
  await expect(link).toHaveText(/725 npm downloads in one week.*Dec 16.*22, 2026/);
  await link.click();
  await expect(page).toHaveURL(/#side-projects$/);
});

test("a first day can be graphed while another package awaits npm's first report", async ({page}) => {
  await page.route("**/api/npm-downloads", route => route.fulfill({json:{
    "webpilot-cli": { ...reports["webpilot-cli"], end: "2026-12-25", downloads: reports["webpilot-cli"].downloads.slice(0, -3) },
    cmdjet: { start: "2026-12-25", end: "2026-12-25", downloads: [454] },
    "petal-workspace": null,
  }}));
  await page.goto("/#side-projects");
  const summary = page.getByRole("group", {name:"npm downloads", exact:true});
  await expect(summary.getByRole("button", {name:/cmdjet/i})).toContainText("454");
  await expect(summary.getByRole("button", {name:/petal-workspace/i})).toContainText(/pending/i);
  await page.getByRole("button", {name:"Show all 12 projects"}).click();
  const cmdjet = page.locator("#cmdjet figure");
  await expect(cmdjet).toContainText("454");
  await expect(cmdjet.getByRole("img")).toBeVisible();
  await expect(cmdjet.getByRole("slider")).toHaveCount(0);
  const petal = page.locator("#petal-workspace figure");
  await expect(petal).toContainText(/pending|waiting|first report/i);
  await expect(petal.locator('svg[role="img"], strong')).toHaveCount(0);
  await petal.scrollIntoViewIfNeeded();
  await expect(petal.getByAltText(/Petal live sessions/)).not.toHaveJSProperty("naturalWidth", 0);
  await petal.getByRole("button", {name:"Petal", exact:true}).click();
  const viewer = page.getByRole("dialog", {name:"Petal"});
  await expect(viewer.getByAltText(/Petal live sessions/)).toHaveCSS("opacity", "1");
  await viewer.getByRole("button", {name: "Next screenshot"}).click();
  await expect(viewer.getByAltText(/Petal handoff/)).toHaveCSS("opacity", "1");
});

test("webpilot keeps its install command available when npm statistics fail", async ({page}) => {
  await page.route("**/api/npm-downloads", route => route.fulfill({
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
  await card.scrollIntoViewIfNeeded();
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
