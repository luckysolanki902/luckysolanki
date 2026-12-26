import { expect, test, type Locator, type Page } from "@playwright/test";

const plane = (page: Page) => page.locator("#contact").getByRole("button", { name: /paper plane/i });

// The temporary layer must contain visible ink, not just a sized canvas.
async function expectInk(canvas: Locator) {
  await expect.poll(() => canvas.evaluate((el: HTMLCanvasElement) => {
    if (!el.width || !el.height) return false;
    const pixels = el.getContext("2d")!.getImageData(0, 0, el.width, el.height).data;
    for (let i = 3; i < pixels.length; i += 4) {
      if (pixels[i] > 0) return true;
    }
    return false;
  })).toBe(true);
}

async function visitContact(page: Page) {
  await page.goto("/#contact");
  await page.evaluate(() => document.fonts.ready);
  const button = plane(page);
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await expect(button.locator("[data-letter] [data-kind=signature]")).toBeAttached();
  await button.scrollIntoViewIfNeeded();
  await expect(button.locator("..")).toHaveAttribute("data-entered", "true");
  await expect(button.locator("svg")).not.toHaveAttribute("data-arriving", "");
  return button;
}

test("the seated character sends a burst of letters on entry and again on return", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const contact = page.locator("#contact");
  const button = plane(page);
  const scene = button.locator("..");
  const svg = button.locator("svg");
  const canvas = button.locator("canvas");
  await expect(svg.locator("[data-letter] [data-kind=signature]")).toBeAttached();
  await expect(scene).not.toHaveAttribute("data-entered", "true");
  await expect(scene.locator("span[aria-hidden]")).toHaveCSS("background-image", /game\/arcade\/boy\.png/);
  await expect(canvas).toHaveCount(1);
  await expect(contact.getByRole("link", { name: "Say hello" })).toHaveAttribute("href", /^mailto:/);
  await expect(contact.getByRole("button")).toHaveCount(1);
  await expect(contact.getByText("Unfold letter")).toHaveCount(0);

  const enter = async () => {
    await scene.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
    await expect(svg).toHaveAttribute("data-arriving", "");
    await expectInk(canvas);
  };
  await enter();
  await expect(svg).not.toHaveAttribute("data-arriving", "");
  await expect(canvas).toHaveJSProperty("width", 0);
  await expect(svg.locator("[data-plane]")).toHaveCSS("opacity", "1");
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(scene).not.toHaveAttribute("data-entered", "true");
  await enter();
  await button.locator("[data-plane] path").click();
  await expect(svg).toHaveAttribute("data-flying", "");
  await expect(svg).not.toHaveAttribute("data-arriving", "");
  await expect(button).toHaveAttribute("aria-expanded", "true");
  const desktopRows = await svg.locator("[data-letter] text").count();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => svg.locator("[data-letter] text").count()).toBeGreaterThan(desktopRows);
  await expect(svg.locator("[data-letter]")).toHaveCSS("opacity", "1");
  await expect(canvas).toHaveJSProperty("width", 0);
});

test("the plane's own glyphs form an inline letter and fold back with the keyboard", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const button = await visitContact(page);
  const svg = button.locator("svg");
  const letter = svg.locator("[data-letter]");
  const canvas = button.locator("canvas");
  const foldedInk = await svg.locator("[data-ink]").allTextContents();
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await expect(svg).toHaveAttribute("data-flying", "");
  await expectInk(canvas);
  await expect(svg).not.toHaveAttribute("data-flying", "");
  await expect(canvas).toHaveJSProperty("width", 0);
  // The postmark moves from the bottom of the plane to the top of the letter.
  const [postmark, ...rows] = await letter.locator("text").allTextContents();
  expect([...rows, postmark].join("").replaceAll(" ", "")).toBe(foldedInk.join("").replaceAll(" ", ""));
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(letter).toHaveCSS("opacity", "1");
  await expect(svg.locator("[data-plane]")).toHaveCSS("opacity", "0");
  await expect(button).toHaveAccessibleDescription(/FROM LUCKNOW.*I’ll wing the art. Never production.*Lucky/);
  await expect(button).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await expect(svg).toHaveAttribute("data-flying", "");
  await expectInk(canvas);
  await expect(svg).not.toHaveAttribute("data-flying", "");
  await expect(canvas).toHaveJSProperty("width", 0);
  await expect(svg.locator("[data-plane]")).toHaveCSS("opacity", "1");
  await expect(letter).toHaveCSS("opacity", "0");
  await expect(button).toBeFocused();
});

test("a second click reverses the partial flight without starting a new full trip", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.clock.install();
  const button = await visitContact(page);
  const svg = button.locator("svg");
  const canvas = button.locator("canvas");
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 2000)));
  await button.locator("[data-plane] path").click();
  await page.clock.runFor(320);
  await expect(svg).toHaveAttribute("data-flying", "");
  await expectInk(canvas);
  await button.click();
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await page.clock.runFor(32);
  await expect(svg).toHaveAttribute("data-flying", "");
  await page.clock.runFor(560);
  await expect(svg).not.toHaveAttribute("data-flying", "");
  await expect(canvas).toHaveJSProperty("width", 0);
  await expect(svg.locator("[data-plane]")).toHaveCSS("opacity", "1");
});

test.describe("reduced motion", () => {
  test.use({ hasTouch: true, reducedMotion: "reduce", viewport: { width: 320, height: 720 } });

  test("a tap reveals the whole letter immediately and reflows it on resize", async ({ page }) => {
    const button = await visitContact(page);
    const svg = button.locator("svg");
    const rows = svg.locator("[data-letter] text");
    await expect(svg).toHaveCSS("opacity", "1");
    await button.locator("[data-plane] path").tap();
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(svg.locator("[data-letter]")).toHaveCSS("opacity", "1");
    await expect(svg).not.toHaveAttribute("data-flying", "");
    await expect(button.locator("canvas")).toHaveJSProperty("width", 0);
    expect(await button.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
    const narrowLines = await rows.count();
    for (const width of [320, 1280, 390]) {
      await page.setViewportSize({ width, height: 720 });
      if (width === 1280) await expect.poll(() => rows.count()).toBeLessThan(narrowLines);
      await expect.poll(() => button.evaluate(el => {
        const box = el.getBoundingClientRect();
        const lines = el.querySelectorAll("[data-letter] text");
        return box.left >= 0 && box.right <= innerWidth && Array.from(lines).every(line => {
          const row = line.getBoundingClientRect();
          return row.left >= box.left - 1 && row.right <= box.right + 1 && row.bottom <= box.bottom + 1;
        });
      })).toBe(true);
      const message = (await rows.allTextContents()).join(" ");
      expect(message).toContain("I let AI draw this plane.");
      expect(message).toContain("I’ll wing the art. Never production. — Lucky");
    }
    await button.tap();
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await expect(svg.locator("[data-plane]")).toHaveCSS("opacity", "1");
  });
});
