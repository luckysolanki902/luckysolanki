import {test,expect} from '@playwright/test';
test('room dialogue stays inside scene and tiles join; pause has animated scene',async({page})=>{
 await page.setViewportSize({width:1440,height:1000});await page.goto('/');
 const blocks=page.locator('[aria-label^="Jump to break brick"]');
 const a=await blocks.nth(0).boundingBox(),b=await blocks.nth(1).boundingBox();expect(Math.abs(a!.x+a!.width-b!.x)).toBeLessThan(1);
 await page.getByRole('button',{name:'Jump to hit the mushroom bonus block'}).click();
 const guide=page.getByText('A mushroom!',{exact:false});await expect(guide).toBeVisible();
 const room=await page.locator('[aria-label="Interactive room"]').boundingBox(),box=await guide.boundingBox();
 expect(box!.y).toBeGreaterThanOrEqual(room!.y);expect(box!.y+box!.height).toBeLessThanOrEqual(room!.y+room!.height);
 await page.screenshot({path:'output/design/arcade/room-dialogue.png'});
 await page.getByRole('button',{name:'Enter green pipe arcade'}).click();
 await expect(page.locator('#task-arena')).toHaveAttribute('data-mode','playing');
 await page.getByRole('button',{name:'Game menu',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Paused.'})).toBeVisible();
 await expect(page.getByRole('button',{name:'Resume →'})).toBeFocused();
 await expect(page.getByRole('button',{name:'Game menu',exact:true})).toHaveCount(0);
 await page.screenshot({path:'output/design/arcade/pause-pixel.png'});
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:'output/design/arcade/pause-pixel-mobile.png'});
 await page.getByRole('button',{name:'Resume →'}).click();await expect(page.locator('#task-arena')).toHaveAttribute('data-mode','playing');
 const hud=page.locator('header[aria-label="Arcade HUD"]');await expect(hud).toBeVisible();
 const h=await hud.boundingBox();expect(h!.x+h!.width).toBeLessThanOrEqual(390);
 await page.screenshot({path:'output/design/arcade/hud-mobile.png'});
 await page.setViewportSize({width:1440,height:1000});await page.screenshot({path:'output/design/arcade/hud-desktop.png'});
});


test('the mushroom grows Lucky from half-size to full-size with reduced motion', async ({ page }) => {
 await page.emulateMedia({ reducedMotion: 'reduce' });
 await page.goto('/');
 const lucky = page.getByLabel('Lucky’s playable character');
 await expect(lucky).toHaveAttribute('data-room-size', 'small');
 await expect(lucky.locator('div').first()).toHaveCSS('scale', '0.5');
 await page.getByRole('button', { name: 'Jump to hit the mushroom bonus block' }).click();
 const mushroom = page.getByRole('button', { name: 'Collect the mushroom power-up' });
 await expect(mushroom).toBeEnabled();
 await mushroom.click();
 await expect(lucky).toHaveAttribute('data-room-size', 'full');
 await expect(mushroom).toHaveCount(0);
 await expect(page.getByText('Full size!', { exact: false })).toBeVisible();
});


test('run-end panel focuses retry and resets the run', async ({ page }) => {
 await page.clock.install();
 await page.emulateMedia({ reducedMotion: 'reduce' });
 await page.setViewportSize({ width: 390, height: 740 });
 await page.goto('/');
 await page.getByRole('button', { name: 'Enter green pipe arcade' }).click();
 await page.getByRole('button', { name: 'Got it ▸' }).click();
 const arena = page.locator('#task-arena');
 for (let elapsed = 0; elapsed < 120_000 && await arena.getAttribute('data-mode') !== 'dead'; elapsed += 8_000) {
  await page.clock.runFor(8_000);
 }
 await page.clock.runFor(1_000);
 const result = page.getByRole('region', { name: 'Run complete' });
 await expect(result).toContainText(/Backlog pressure hit 100%|A falling task ended the run/);
 const retry = result.getByRole('button', { name: 'Try again ↻' });
 await expect(retry).toBeFocused();
 await expect(retry).toBeInViewport();
 await page.screenshot({ path: 'output/design/arcade/run-end-mobile.png' });
 await retry.click();
 await page.clock.runFor(40);
 await expect(arena).toHaveAttribute('data-mode', 'playing');
 await expect(arena).toHaveAttribute('data-score', '0');
 await expect(arena).toBeFocused();
});
