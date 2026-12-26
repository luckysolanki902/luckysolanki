import { expect, test } from "@playwright/test";

const site = "https://www.luckysolanki.com";
const articles = ["/stories/journey", "/stories/ai", "/work/blitzit", "/work/maddycustom"];

for (const width of [390, 1280]) {
  test(`the hero loads only its visible artwork at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 820 });
    const requests = new Set<string>();
    page.on("request", request => requests.add(new URL(request.url()).pathname));
    await page.goto("/");
    const room = page.locator("#playable-room");
    await expect(room).toHaveAttribute("data-ready", "true");
    const period = await room.getAttribute("data-period");
    const suffix = width <= 600 ? "-small.webp" : ".webp";
    expect([...requests].filter(path => /^\/game\/room-(day|night)/.test(path)))
      .toEqual([`/game/room-${period}${suffix}`]);
    expect([...requests].filter(path => path.startsWith("/game/sprites/boy-room")))
      .toEqual([`/game/sprites/boy-room${suffix}`]);
    expect([...requests].some(path => path.startsWith("/images/side-projects/"))).toBe(false);
    const other = period === "day" ? "night" : "day";
    await page.getByRole("button", { name: `Switch to ${other} mode` }).click();
    const layer = room.locator(`[data-lighting="${other}"]`);
    await expect(layer).toHaveCSS("opacity", "1");
    await expect(layer).toHaveCSS("background-image", new RegExp(`room-${other}${suffix}`));
    await page.locator("#side-projects").scrollIntoViewIfNeeded();
    await expect.poll(() => requests.has("/images/side-projects/rolebird.webp")).toBe(true);
  });
}

test("public pages have distinct metadata and the sitemap lists only canonical pages", async ({ page, request }) => {
  const paths = ["/", "/blog", "/work", ...articles, "/arcade", "/privacy"];
  const robots = await request.get("/robots.txt");
  expect(await robots.text()).toContain(`Sitemap: ${site}/sitemap.xml`);
  const sitemap = await request.get("/sitemap.xml");
  const locations = Array.from((await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g), match => match[1]);
  expect(locations.sort()).toEqual(paths.map(path => site + path).sort());
  const titles = new Set<string>();
  const descriptions = new Set<string>();
  for (const path of paths) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    // Inspect the initial HTML without running bundles or requesting images.
    const head = (await response.text()).replace(/<script(?![^>]*application\/ld\+json)[^>]*>[\s\S]*?<\/script>/gi, "");
    await page.setContent(head, { waitUntil: "domcontentloaded" });
    titles.add(await page.title());
    const description = await page.locator('meta[name="description"]').getAttribute("content");
    expect(description).toBeTruthy();
    descriptions.add(description!);
    // Next can serialize an origin with or without its trailing slash.
    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    const shareUrl = await page.locator('meta[property="og:url"]').getAttribute("content");
    expect(new URL(canonical!).href).toBe(site + path);
    expect(new URL(shareUrl!).href).toBe(site + path);
    await expect(page.locator('meta[name="robots"]')).not.toHaveAttribute("content", /noindex/);
    const entries = await page.locator('script[type="application/ld+json"]').evaluateAll(scripts =>
      scripts.map(script => JSON.parse(script.textContent!)));
    if (path === "/") {
      expect(entries[0]["@graph"]).toContainEqual(expect.objectContaining({
        "@type": "ProfilePage", mainEntity: expect.objectContaining({ "@type": "Person", name: "Lucky Solanki" }),
      }));
    } else if (articles.includes(path)) {
      expect(entries).toContainEqual(expect.objectContaining({
        "@type": "Article", mainEntityOfPage: site + path, author: expect.objectContaining({url: site + "/"}),
      }));
    }
  }
  expect(titles.size).toBe(paths.length);
  expect(descriptions.size).toBe(paths.length);
});

test("published links redirect permanently and invented posts are 404s", async ({ request }) => {
  for (const [oldPath, destination] of [
    ["/stories/blitzit", "/work/blitzit"], ["/stories/maddycustom", "/stories/journey"],
    ["/blog/blitzit-3-platform-rewrite", "/work/blitzit"], ["/blog/maddycustom-admin-ops", "/work/maddycustom"],
  ]) {
    const response = await request.get(oldPath, { maxRedirects: 0 });
    expect(response.status(), oldPath).toBe(308);
    expect(new URL(response.headers().location, site).pathname).toBe(destination);
  }
  for (const path of ["/blog/missing-post", "/stories/missing-issue", "/work/missing-project"]) {
    expect((await request.get(path, {maxRedirects: 0})).status(), path).toBe(404);
  }
  const form = await request.get("/testimonial");
  expect(await form.text()).toMatch(/name="robots" content="noindex/);
});
