import { expect, test, type Page } from "@playwright/test";

type AudioProbe = typeof window & {
  sounds: { contexts: number; tones: number; samples: number; room: number; browsing: number };
  blockAutoplay?: boolean;
};
const sounds = (page: Page) => page.evaluate(() => (window as AudioProbe).sounds);

// Use the browser's actual scheduler. The blocked cases below also exercise a
// suspended context on machines where localhost always has autoplay permission.
test.use({
  launchOptions: async ({ launchOptions }, provide) => {
    await provide({ ...launchOptions, args: [...(launchOptions.args ?? []), "--autoplay-policy=no-user-gesture-required"] });
  },
});

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const counts = { contexts: 0, tones: 0, samples: 0, room: 0, browsing: 0 };
    (window as AudioProbe).sounds = counts;
    let activated = false;
    for (const event of ["pointerdown", "pointerup", "keydown", "click"]) {
      window.addEventListener(event, e => { if (e.isTrusted) activated = true; }, true);
    }
    window.AudioContext = class extends AudioContext {
      private blocked = Boolean((window as AudioProbe).blockAutoplay);
      constructor(options?: AudioContextOptions) {
        super(options);
        counts.contexts++;
      }
      get state() { return this.blocked ? "suspended" : super.state; }
      resume() {
        if (this.blocked && !activated) return Promise.reject(new DOMException("Gesture required", "NotAllowedError"));
        this.blocked = false;
        return super.resume();
      }
      createOscillator() {
        const node = super.createOscillator();
        const start = node.start.bind(node), stop = node.stop.bind(node);
        let onset = 0;
        node.start = (at = 0) => { counts.tones++; onset = at; start(at); };
        node.stop = (at = 0) => {
          // Only the slow room score sustains triangle notes. Only the faster
          // browsing score has a square-wave backbeat. UI effects do neither.
          if (node.type === "triangle" && at - onset > 0.6) counts.room++;
          if (node.type === "square") counts.browsing++;
          stop(at);
        };
        return node;
      }
      createBufferSource() { counts.samples++; return super.createBufferSource(); }
    };
  });
});

test("autoplay follows the hero in both directions and continues into a comic", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect.poll(async () => (await sounds(page)).room).toBeGreaterThan(0);
  expect((await sounds(page)).browsing).toBe(0);
  await page.locator("#work").evaluate(el => el.scrollIntoView({ behavior: "instant" }));
  await expect.poll(async () => (await sounds(page)).browsing).toBeGreaterThan(0);
  const beforeReturn = await sounds(page);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect.poll(async () => (await sounds(page)).room).toBeGreaterThan(beforeReturn.room);
  await page.getByRole("link", { name: /Building the backend at Blitzit/ }).click();
  await expect(page).toHaveURL(/\/work\/blitzit$/);
  const beforeReading = await sounds(page);
  await expect.poll(async () => (await sounds(page)).browsing).toBeGreaterThan(beforeReading.browsing);
  expect(beforeReading.room).toBeGreaterThan(beforeReturn.room);
  expect((await sounds(page)).contexts).toBe(1);
});

test.describe("when autoplay is blocked", () => {
  test.use({ hasTouch: true });
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => { (window as AudioProbe).blockAutoplay = true; });
  });

  test("a click on blank space starts the room score without a second context", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("[data-room-audio]")).toBeEnabled();
    await page.getByRole("navigation", { name: "Portfolio navigation" }).getByText("Work").hover();
    expect(await sounds(page)).toMatchObject({ contexts: 1, tones: 0 });
    await page.mouse.click(5, 150);
    await expect.poll(async () => (await sounds(page)).room).toBeGreaterThan(0);
    expect((await sounds(page)).contexts).toBe(1);
  });

  test("tapping ordinary article text starts the browsing score", async ({ page }) => {
    await page.goto("/stories/journey");
    await expect(page.locator("[data-room-audio]")).toBeEnabled();
    expect(await sounds(page)).toMatchObject({ contexts: 1, tones: 0 });
    await page.getByRole("heading", { level: 1 }).tap();
    await expect.poll(async () => (await sounds(page)).browsing).toBeGreaterThan(0);
    expect((await sounds(page)).room).toBe(0);
  });

  test("keyboard input starts the browsing score on a deep link", async ({ page }) => {
    await page.goto("/#work");
    await expect(page.locator("[data-room-audio]")).toBeEnabled();
    await expect(page.locator("#playable-room")).not.toBeInViewport();
    expect(await sounds(page)).toMatchObject({ contexts: 1, tones: 0 });
    await page.keyboard.press("Enter");
    await expect.poll(async () => (await sounds(page)).browsing).toBeGreaterThan(0);
    expect((await sounds(page)).room).toBe(0);
  });

  test("a batched room entrance and exit starts the browsing score", async ({ page }) => {
    // Reproduce a fast fragment scroll deterministically by delivering both real
    // observations together, regardless of how busy the browser happens to be.
    await page.addInitScript(() => {
      window.IntersectionObserver = class extends IntersectionObserver {
        constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
          let entrance: IntersectionObserverEntry | undefined;
          super((entries, observer) => {
            const latest = entries[entries.length - 1];
            if (latest.target.id !== "playable-room") return callback(entries, observer);
            if (latest.isIntersecting) {
              entrance = latest;
              latest.target.setAttribute("data-test-observation", "entered");
            } else if (entrance) {
              callback([entrance, latest], observer);
              latest.target.setAttribute("data-test-observation", "exited");
            }
          }, options);
        }
      };
    });
    await page.goto("/");
    const room = page.locator("#playable-room");
    await expect(room).toHaveAttribute("data-test-observation", "entered");
    await page.locator("#work").evaluate(el => el.scrollIntoView({ behavior: "instant" }));
    await expect(room).toHaveAttribute("data-test-observation", "exited");
    await page.keyboard.press("Enter");
    await expect.poll(async () => (await sounds(page)).browsing).toBeGreaterThan(0);
    expect((await sounds(page)).room).toBe(0);
  });
});

test("mute survives navigation and blocks automatic and manual playback", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Music and sound effects" }).click();
  await page.goto("/stories/journey");
  await expect(page.getByRole("button", { name: "Music and sound effects" })).toHaveAttribute("aria-pressed", "false");
  await page.mouse.click(5, 150);
  await page.keyboard.press("ArrowRight");
  expect((await sounds(page)).contexts).toBe(0);
});

for (const width of [320, 1280]) {
  test(`privacy and testimonial headers share one mute setting at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    const toggle = page.getByRole("button", { name: "Music and sound effects" });
    await page.goto("/privacy");
    await expect(toggle).toBeInViewport();
    await expect.poll(async () => (await sounds(page)).browsing).toBeGreaterThan(0);
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await page.goto("/testimonial");
    await expect(toggle).toBeInViewport();
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect((await sounds(page)).contexts).toBe(0);
    await toggle.click();
    await expect.poll(async () => (await sounds(page)).browsing).toBeGreaterThan(0);
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
  });
}

test("a pointer can hover controls after the first gesture without also starting muted music", async ({page}) => {
  await page.addInitScript(() => localStorage.setItem("lucky-audio", JSON.stringify({sound:true,music:false})));
  await page.goto("/");
  await expect(page.locator("#playable-room")).toHaveAttribute("data-ready", "true");
  await page.getByRole("heading", { level: 1 }).click();
  await expect.poll(async () => (await sounds(page)).contexts).toBe(1);
  expect((await sounds(page)).tones).toBe(0);
  await page.getByRole("navigation", { name: "Portfolio navigation" }).getByText("Work").hover();
  await expect.poll(async () => (await sounds(page)).tones).toBe(1);
});

test("keyboard page turns make one paper sound and respect a music-only mute", async ({page}) => {
  await page.addInitScript(() => localStorage.setItem("lucky-audio", JSON.stringify({sound:true,music:false})));
  await page.goto("/stories/journey");
  await expect(page.getByRole("button", { name: "Music and sound effects" })).toBeEnabled();
  await expect(page.getByRole("button", { name: "Next page" })).toBeEnabled();
  await page.keyboard.press("ArrowRight");
  await expect.poll(async () => (await sounds(page)).samples).toBe(1);
  await page.getByRole("button", { name:"Previous page" }).click();
  await expect.poll(async () => (await sounds(page)).samples).toBe(2);
  expect((await sounds(page)).tones).toBe(0);
});
