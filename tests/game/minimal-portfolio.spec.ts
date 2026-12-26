import { test, expect } from '@playwright/test';

test('portfolio navigation scrolls, work expands inline, and the arcade is opt-in', async ({page}) => {
  await page.goto('/');
  await expect(page.getByRole('heading',{level:1})).toHaveAccessibleName('I build the hard parts of product software.');
  await expect(page.locator('#home #playable-room')).toHaveAttribute('data-ready','true');
  await page.getByRole('navigation',{name:'Portfolio navigation'}).getByRole('link',{name:'Work',exact:true}).click();
  await expect(page).toHaveURL(/#work$/);
  await expect(page.getByRole('heading',{name:'Where I’ve worked.'})).toBeInViewport();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.locator('#work summary').first().click();
  await expect(page.getByText('Building the Blitzit 3.0 backend:',{exact:false})).toBeVisible();
  await page.locator('#work summary').first().click();
  await expect(page.locator('#work details').first()).not.toHaveAttribute('open','');
  await page.reload();
  await expect(page.getByRole('heading',{name:'Where I’ve worked.'})).toBeInViewport();
  await page.getByRole('link',{name:'Play the arcade'}).click();
  await expect(page.locator('#playable-room')).toHaveAttribute('data-phase','room');
});

test('the toolkit shows all tools without a default selection or caption',async({page})=>{
  await page.goto('/#skills');
  const stack = page.getByRole('group',{name:'Technology skills'});
  await expect(stack.getByRole('list')).toHaveCount(4);
  await expect(stack.getByRole('listitem')).toHaveCount(20);
  await expect(stack.locator('button, #skill-description')).toHaveCount(0);
  const data = stack.getByRole('list',{name:'Data & storage'});
  const postgres = data.getByRole('listitem').filter({hasText:'PostgreSQL'});
  await postgres.hover({position:{x:50,y:32}});
  for (const img of await stack.locator('img').all()) {
    await expect.poll(()=>img.evaluate((el:HTMLImageElement)=>el.complete && el.naturalWidth>0)).toBe(true);
  }
  const marker = data.locator('..').locator('circle');
  await expect(marker).toBeVisible();
  const toolBox = (await postgres.locator('span').boundingBox())!;
  await expect.poll(async()=>{
    const point = (await marker.boundingBox())!;
    return Math.abs(point.x + point.width / 2 - toolBox.x - toolBox.width / 2);
  }).toBeLessThan(8);
  const accent = await page.locator('#contact em').evaluate(el=>getComputedStyle(el).color);
  await page.mouse.down();
  await expect(postgres).toHaveCSS('color',accent);
  await page.mouse.up();
  await page.mouse.move(0,0);
  await expect(marker.locator('..')).toHaveCSS('opacity','0');
  await page.emulateMedia({reducedMotion:'reduce'});
  await postgres.hover();
  await expect(marker).toBeHidden();
  await expect(postgres).toHaveCSS('transform','none');
});

test('a single persistent audio toggle works',async({page})=>{
  await page.goto('/arcade');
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
  await page.goto('/arcade');
  const room = page.locator('#playable-room');
  await expect(theme).toHaveAttribute('data-theme', 'dark');
  await expect(room).toHaveAttribute('data-period', 'night');
  await page.clock.setFixedTime(new Date('2026-12-13T07:00:00Z'));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(theme).toHaveAttribute('data-theme', 'light');
  await expect(room).toHaveAttribute('data-period', 'day');
  await page.goto('/');
  await page.getByRole('button', {name:'Switch to night mode'}).click();
  await page.goto('/arcade');
  await page.reload();
  await expect(theme).toHaveAttribute('data-theme', 'dark');
  await expect(room).toHaveAttribute('data-period', 'night');
});

test('mobile sections remain in flow and keyboard play is scoped to room',async({page})=>{
  await page.setViewportSize({width:320,height:740});
  await page.goto('/');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
  await page.getByRole('navigation',{name:'Portfolio navigation'}).getByRole('link',{name:'Contact',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Let’s build the next thing.'})).toBeInViewport();
  await page.getByRole('link',{name:'Back to top'}).click();
  await expect(page.locator('#home #playable-room')).toBeInViewport();
  await expect(page).toHaveURL(/#top$/);
  await expect(page.locator('#playable-room')).toHaveAttribute('data-ready','true');
  const actor=page.getByLabel('Lucky’s playable character');
  const before=await actor.getAttribute('style');
  await page.keyboard.down('ArrowRight');await page.waitForTimeout(150);await page.keyboard.up('ArrowRight');
  expect(await actor.getAttribute('style')).toBe(before);
  await page.getByLabel('Interactive room',{exact:true}).focus();
  await page.keyboard.down('ArrowRight');await page.waitForTimeout(200);await page.keyboard.up('ArrowRight');
  expect(await actor.getAttribute('style')).not.toBe(before);
});

test('project navigation works with reduced motion', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  await page.getByRole('navigation',{name:'Portfolio navigation'}).getByRole('link',{name:'Projects'}).click();
  await expect(page).toHaveURL(/#side-projects$/);
  await expect(page.locator('#side-projects-title')).toBeInViewport();
});

test('room instructions wait for play and stay dismissed on reload',async({page})=>{
  await page.goto('/arcade');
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

test('each gallery story has its own build notes', async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/#projects');
  const gallery=page.locator('#projects');
  const notes=gallery.locator('#project-notes');
  for(const [name,tech] of [['Dailicle','Notion'],['Avana','WebRTC'],['AutoRemov','Postgres'],['Spyll','Socket.IO']]){
    await gallery.getByRole('button',{name,exact:true}).click();
    await expect(notes).toBeHidden();
    await expect(gallery.locator('article svg[viewBox="0 0 320 146"]')).toHaveCount(0);
    await gallery.getByRole('button',{name:'Behind the build'}).click();
    await expect(notes).toBeVisible();
    await expect(notes).toContainText(tech);
    await expect(gallery.locator('article a')).toHaveCount(name==='AutoRemov'?0:1);
  }
  await page.setViewportSize({width:320,height:760});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
});
