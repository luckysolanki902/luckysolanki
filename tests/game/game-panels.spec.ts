import {test,expect, type Locator} from '@playwright/test';

async function checkPrimaryAction(panel: Locator, label: string) {
 const primary = panel.getByRole('button', {name:label, exact:true});
 const back = panel.getByRole('button', {name:'Back to portfolio'});
 await expect(primary).toBeFocused();
 await expect(primary).toBeInViewport();
 const main = (await primary.boundingBox())!;
 const secondary = (await back.boundingBox())!;
 expect(main.height).toBeGreaterThanOrEqual(48);
 expect(secondary.height).toBeGreaterThanOrEqual(44);
 expect(main.width).toBeGreaterThan(secondary.width * 2);
}

test('the green pipe launches the game without a separate overlay button on narrow phones', async ({page}) => {
 await page.setViewportSize({width:320, height:680});
 await page.goto('/');
 const room = page.locator('#playable-room');
 await expect(room).toHaveAttribute('data-ready','true');
 await expect(room.getByRole('button',{name:'Play arcade'})).toHaveCount(0);
 const pipe = room.getByRole('button',{name:'Enter green pipe arcade'});
 await expect(pipe).toBeInViewport({ratio:0.99});
 await pipe.click();
 await expect(page.getByRole('complementary',{name:'Play tip'})).toBeVisible();
 await page.keyboard.press('Enter');
 await page.keyboard.press('Escape');
 await checkPrimaryAction(page.getByRole('region',{name:'Game paused'}),'Resume');
 await page.keyboard.press('Enter');
 await expect(page.locator('#task-arena')).toBeFocused();
});
test('room dialogue stays inside scene and tiles join; pause has animated scene',async({page})=>{
 await page.setViewportSize({width:1440,height:1000});await page.goto('/arcade');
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
 await checkPrimaryAction(page.getByRole('region',{name:'Game paused'}),'Resume');
 await expect(page.getByRole('button',{name:'Game menu',exact:true})).toHaveCount(0);
 await page.screenshot({path:'output/design/arcade/pause-pixel.png'});
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:'output/design/arcade/pause-pixel-mobile.png'});
 await page.getByRole('button',{name:'Resume'}).click();await expect(page.locator('#task-arena')).toHaveAttribute('data-mode','playing');
 const hud=page.locator('header[aria-label="Arcade HUD"]');await expect(hud).toBeVisible();
 const h=await hud.boundingBox();expect(h!.x+h!.width).toBeLessThanOrEqual(390);
 await page.screenshot({path:'output/design/arcade/hud-mobile.png'});
 await page.setViewportSize({width:1440,height:1000});await page.screenshot({path:'output/design/arcade/hud-desktop.png'});
});


test('the mushroom grows Lucky from half-size to full-size with reduced motion', async ({ page }) => {
 await page.emulateMedia({ reducedMotion: 'reduce' });
 await page.goto('/arcade');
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
 await page.goto('/arcade');
 await page.getByRole('button', { name: 'Enter green pipe arcade' }).click();
 await page.getByRole('button', { name: 'Got it ▸' }).click();
 const arena = page.locator('#task-arena');
 for (let elapsed = 0; elapsed < 120_000 && await arena.getAttribute('data-mode') !== 'dead'; elapsed += 8_000) {
  await page.clock.runFor(8_000);
 }
 await page.clock.runFor(1_000);
 const result = page.getByRole('region', { name: 'Run complete' });
 await expect(result).toContainText(/Backlog pressure hit 100%|A falling task ended the run/);
 const retry = result.getByRole('button', { name: 'Play again' });
 await checkPrimaryAction(result,'Play again');
 await page.screenshot({ path: 'output/design/arcade/run-end-mobile.png' });
 await retry.click();
 await page.clock.runFor(40);
 await expect(arena).toHaveAttribute('data-mode', 'playing');
 await expect(arena).toHaveAttribute('data-score', '0');
 await expect(arena).toBeFocused();
});
