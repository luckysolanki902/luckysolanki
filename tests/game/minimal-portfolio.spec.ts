import { test, expect } from '@playwright/test';

test('portfolio navigation scrolls, work expands inline, and room stays compact', async ({page}) => {
  await page.goto('/');
  await expect(page.getByRole('heading',{name:'Lucky Solanki.'})).toBeVisible();
  expect((await page.locator('#playable-room').boundingBox())!.height).toBeLessThan(330);
  await page.getByRole('navigation',{name:'Portfolio navigation'}).getByRole('link',{name:'Work',exact:true}).click();
  await expect(page).toHaveURL(/#work$/);
  await expect(page.getByRole('heading',{name:'Work experience.'})).toBeInViewport();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.locator('#work summary').first().click();
  await expect(page.getByText('Building the Blitzit 3.0 backend:',{exact:false})).toBeVisible();
  await page.locator('#work summary').first().click();
  await expect(page.locator('#work details').first()).not.toHaveAttribute('open','');
  await page.reload();
  await expect(page.getByRole('heading',{name:'Work experience.'})).toBeInViewport();
  await expect(page.locator('#playable-room')).toHaveAttribute('data-phase','room');
});

test('stack selection and a single persistent audio toggle work',async({page})=>{
  await page.goto('/');
  await page.getByRole('button',{name:'PostgreSQL',exact:true}).click();
  await expect(page.locator('#skill-description')).toContainText('AutoRemov');
  for (const img of await page.locator('[aria-label="Technology skills"] img').all()) {
    expect(await img.evaluate((el:HTMLImageElement)=>el.complete && el.naturalWidth>0)).toBe(true);
  }
  const audio = page.getByRole('button', {name:'Music and sound effects'});
  await expect(audio).toHaveAttribute('aria-pressed','true');
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('lucky-audio')!));
  await audio.click();
  expect(await saved()).toEqual({sound:false, music:false});
  await page.reload();
  await expect(audio).toHaveAttribute('aria-pressed','false');
  await audio.click();
  expect(await saved()).toEqual({sound:true, music:true});
  await expect(audio).toHaveAttribute('aria-pressed','true');
});

test.use({timezoneId: 'UTC'});

test('the clock sets the room and page together until the visitor chooses a mode', async ({page}) => {
  await page.clock.setFixedTime(new Date('2026-12-13T06:55:00Z'));
  await page.goto('/');
  const theme = page.locator('html');
  const room = page.locator('#playable-room');
  await expect(theme).toHaveAttribute('data-theme', 'dark');
  await expect(room).toHaveAttribute('data-period', 'night');
  await page.clock.setFixedTime(new Date('2026-12-13T07:00:00Z'));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(theme).toHaveAttribute('data-theme', 'light');
  await expect(room).toHaveAttribute('data-period', 'day');
  await page.getByRole('navigation', {name:'Portfolio navigation'}).getByRole('button', {name:'Switch to night mode'}).click();
  await page.reload();
  await expect(theme).toHaveAttribute('data-theme', 'dark');
  await expect(room).toHaveAttribute('data-period', 'night');
});

test('cursor glow is decorative, tracks the pointer and respects reduced motion', async ({page}) => {
  await page.goto('/');
  await expect(page.locator('#playable-room')).toHaveAttribute('data-ready','true');
  const glow = page.locator('[class*="cursorGlow"]');
  await page.mouse.move(260, 230);
  await expect(glow).toHaveAttribute('data-visible', '');
  await expect(glow).toHaveCSS('pointer-events','none');
  await page.mouse.down();
  expect(await glow.evaluate(el => el.getAnimations({subtree:true}).some(a => a.effect?.getTiming().duration === 340))).toBe(true);
  await page.mouse.up();
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(glow).toBeHidden();
});

test('mobile sections remain in flow and keyboard play is scoped to room',async({page})=>{
  await page.setViewportSize({width:320,height:740});
  await page.goto('/');
  await expect(page.locator('#playable-room')).toHaveAttribute('data-ready','true');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
  await page.getByRole('navigation',{name:'Portfolio navigation'}).getByRole('link',{name:'Contact',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Let’s build the next thing.'})).toBeInViewport();
  await page.goto('/');
  const actor=page.getByLabel('Lucky’s playable character');
  const before=await actor.getAttribute('style');
  await page.keyboard.down('ArrowRight');await page.waitForTimeout(150);await page.keyboard.up('ArrowRight');
  expect(await actor.getAttribute('style')).toBe(before);
  await page.getByLabel('Interactive room',{exact:true}).focus();
  await page.keyboard.down('ArrowRight');await page.waitForTimeout(200);await page.keyboard.up('ArrowRight');
  expect(await actor.getAttribute('style')).not.toBe(before);
});

test('the name stays on one line and the cat respects reduced motion', async ({page}) => {
  await page.goto('/');
  const name = page.locator('#home h1');
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320, 390, 650, 651, 1440]) {
    await page.setViewportSize({width, height: 800});
    expect(await name.evaluate(el => el.clientHeight <= Math.ceil(parseFloat(getComputedStyle(el).lineHeight)))).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
  const tail = name.locator("svg path").first();
  await expect(tail).toHaveCSS('animation-iteration-count','infinite');
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(tail).toHaveCSS('animation-name','none');
  await page.getByRole('navigation',{name:'Portfolio navigation'}).getByRole('link',{name:'Projects'}).click();
  await expect(page).toHaveURL(/#side-projects$/);
  await expect(page.locator('#side-projects-title')).toBeInViewport();
});

test('room instructions wait for play and stay dismissed on reload',async({page})=>{
  await page.goto('/');
  const tip=page.getByText('This room is playable!');
  await expect(tip).toBeVisible();
  const room=page.getByLabel('Interactive room',{exact:true});
  await room.focus();
  await expect(tip).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(tip).toBeHidden();
  await page.reload();
  await expect(page.locator('#playable-room')).toHaveAttribute('data-ready','true');
  await expect(tip).toBeHidden();
});
test('curved gallery can be swiped, enlarged and navigated with keys',async({page})=>{
  await page.goto('/#projects');
  const projects=page.locator('#projects');
  await expect(projects.locator('h3')).toHaveText('Avana');
  await expect(projects.getByText(/Freelance ·/)).toBeVisible();
  const center=projects.getByRole('button',{name:'Enlarge Avana'});
  await center.scrollIntoViewIfNeeded();
  const box=(await center.boundingBox())!;
  await page.mouse.move(box.x+box.width/2,box.y+80);
  await page.mouse.down();
  await page.mouse.move(box.x+50,box.y+80,{steps:8});
  await page.mouse.up();
  await expect(projects.locator('h3')).toHaveText('AutoRemov');
  await projects.getByRole('button',{name:'AutoRemov',exact:true}).press('ArrowRight');
  await expect(projects.getByText(/Founder · 20/)).toBeVisible();
  await projects.getByRole('button',{name:'Enlarge Dailicle'}).click();
  await expect(projects.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(projects.getByRole('dialog')).toBeHidden();
});

test('each gallery story has its own build notes and illustration', async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/#projects');
  const gallery=page.locator('#projects');
  const notes=gallery.locator('#project-notes');
  for(const [name,tech] of [['Dailicle','Notion'],['Avana','WebRTC'],['AutoRemov','Postgres'],['Spyll','Socket.IO']]){
    await gallery.getByRole('button',{name,exact:true}).click();
    await expect(notes).toBeHidden();
    await expect(gallery.locator('article svg[viewBox="0 0 320 146"]')).toHaveCSS('animation-name','none');
    await gallery.getByRole('button',{name:'Behind the build'}).click();
    await expect(notes).toBeVisible();
    await expect(notes).toContainText(tech);
    await expect(gallery.locator('article a')).toHaveCount(name==='AutoRemov'?0:1);
  }
  await page.setViewportSize({width:320,height:760});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
});
