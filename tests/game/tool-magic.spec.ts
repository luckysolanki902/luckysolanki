import { expect, test } from '@playwright/test';

test('the toolkit star follows each label and the two release trails settle', async ({ page }) => {
  await page.goto('/#skills');
  const tools = page.getByRole('list', { name: 'Backend' });
  const row = tools.locator('..');
  const marker = row.locator('circle');
  const trails = row.locator('[data-direction]');
  const active = () => trails.evaluateAll(nodes => nodes.filter(n => n.getAnimations().length).length);
  const items = tools.getByRole('listitem');
  await items.first().hover();
  await items.last().hover({ position: { x: 4, y: 28 } });
  await expect(marker.locator('..')).toHaveCSS('opacity', '1');
  await expect.poll(async () => {
    const star = (await marker.boundingBox())!;
    const label = (await items.last().locator('span').boundingBox())!;
    return Math.abs(star.x + star.width / 2 - label.x - label.width / 2);
  }).toBeLessThan(1);
  await page.mouse.down();
  await page.mouse.up();
  await expect.poll(active).toBe(2);
  await expect.poll(active).toBe(0);
  await page.mouse.move(0, 0);
  await expect(marker.locator('..')).toHaveCSS('opacity', '0');

  await items.first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(items.nth(1)).toBeFocused();
  await expect(marker.locator('..')).toHaveCSS('opacity', '1');
  await page.keyboard.press('Enter');
  await expect.poll(active).toBe(2);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('list', { name: 'Data & storage' }).getByRole('listitem').first()).toBeFocused();
});

test('touch plucks a row without overflow and reduced motion skips the effect', async ({ browser }) => {
  const page = await browser.newPage({ hasTouch: true, viewport: { width: 360, height: 800 } });
  try {
    await page.goto('/#skills');
    const tools = page.getByRole('list', { name: 'Web & delivery' });
    const last = tools.getByRole('listitem').last();
    const trail = tools.locator('..').locator('[data-direction]').first();
    const animated = () => trail.evaluate(el => el.getAnimations().length > 0);
    await last.tap();
    await expect.poll(animated).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
    await expect.poll(animated).toBe(false);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await last.tap();
    expect(await animated()).toBe(false);
    await expect(trail).toBeHidden();
  } finally {
    await page.close();
  }
});

test('the testimonial hover leaves the quote selectable and the dialog usable', async ({ page }) => {
  await page.goto('/#reviews');
  const open = page.getByRole('button', { name: /^Read full testimonial/ }).first();
  test.skip(!await open.count(), 'No long published testimonial');
  const quote = open.locator('..').getByRole('blockquote');
  const animation = () => quote.evaluate(el => getComputedStyle(el, '::before').animationName);
  await quote.hover();
  expect(await animation()).not.toBe('none');
  await expect(page.locator('#reviews canvas, #top > [data-visible]')).toHaveCount(0);
  await expect(quote).toHaveCSS('background-image', 'none');
  const selected = await quote.evaluate(el => {
    const selection = window.getSelection()!;
    selection.selectAllChildren(el);
    return selection.toString();
  });
  expect(selected).toEqual(await quote.textContent());
  await open.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(open).toBeFocused();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await quote.hover();
  expect(await animation()).toBe('none');
});
