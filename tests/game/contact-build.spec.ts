import { expect, test, type Page } from "@playwright/test";

const plane = (page: Page) => page.locator("#contact").getByRole("button", { name: /paper plane/i });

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
  await expect(svg.locator("[data-letter] [data-kind=signature]")).toBeAttached();
  await expect(scene).not.toHaveAttribute("data-entered", "true");
  await expect(scene.locator("span[aria-hidden]")).toHaveCSS("background-image", /game\/arcade\/boy\.png/);
  await expect(contact.locator("canvas")).toHaveCount(0);
  await expect(contact.getByRole("link", { name: "Say hello" })).toHaveAttribute("href", /^mailto:/);
  await expect(contact.getByRole("button")).toHaveCount(1);
  await expect(contact.getByText("Unfold letter")).toHaveCount(0);

  const enter = async () => {
    await scene.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
    await expect(svg).toHaveAttribute("data-arriving", "");
    const burst = svg.locator("[data-flight] text");
    expect(await burst.count()).toBeGreaterThan(100);
    expect(await burst.first().evaluate(el => el.getAnimations().length)).toBeGreaterThan(0);
  };
  await enter();
  await expect(svg).not.toHaveAttribute("data-arriving", "");
  await expect(svg.locator("[data-flight] text")).toHaveCount(0);
  await expect(svg.locator("[data-plane]")).toHaveCSS("opacity", "1");
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(scene).not.toHaveAttribute("data-entered", "true");
  await enter();
  await button.locator("[data-plane] path").click();
  await expect(svg).toHaveAttribute("data-flying", "");
  await expect(svg).not.toHaveAttribute("data-arriving", "");
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await expect(svg.locator("[data-letter]")).toHaveCSS("opacity", "1");
});

test("the plane's own glyphs form an inline letter and fold back with the keyboard", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const button = await visitContact(page);
  const svg = button.locator("svg");
  const letter = svg.locator("[data-letter]");
  const foldedInk = await svg.locator("[data-ink]").allTextContents();
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await expect(svg).toHaveAttribute("data-flying", "");
  const glyphs = await svg.locator("[data-flight] text").allTextContents();
  expect(glyphs.join("")).toBe(foldedInk.join("").replaceAll(" ", ""));
  await expect(svg).not.toHaveAttribute("data-flying", "");
  await expect(svg.locator("[data-flight] text")).toHaveCount(0);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(letter).toHaveCSS("opacity", "1");
  await expect(svg.locator("[data-plane]")).toHaveCSS("opacity", "0");
  await expect(button).toHaveAccessibleDescription(/FROM LUCKNOW.*I’ll wing the art. Never production.*Lucky/);
  await expect(button).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await expect(svg).not.toHaveAttribute("data-flying", "");
  await expect(svg.locator("[data-plane]")).toHaveCSS("opacity", "1");
  await expect(letter).toHaveCSS("opacity", "0");
  await expect(button).toBeFocused();
});

test("a second click during flight reverses the existing glyph animations", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const button = await visitContact(page);
  const svg = button.locator("svg");
  await button.locator("[data-plane] path").click();
  await expect(svg).toHaveAttribute("data-flying", "");
  const first = svg.locator("[data-flight] text").first();
  // Hold the flight halfway so slow test machines can reverse it before it ends.
  const before = await first.evaluateHandle(el => {
    for (const effect of el.parentElement!.getAnimations({ subtree: true })) {
      effect.pause();
      effect.currentTime = Number(effect.effect!.getTiming().duration) / 2;
    }
    return el.getAnimations()[0];
  });
  await button.click();
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await expect.poll(() => before.evaluate(animation => animation.playbackRate)).toBeLessThan(0);
  await expect(svg).not.toHaveAttribute("data-flying", "");
  await expect(svg.locator("[data-flight] text")).toHaveCount(0);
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
    await expect(svg.locator("[data-flight] text")).toHaveCount(0);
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
