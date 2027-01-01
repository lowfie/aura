import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openLauncher, wait } from './browser.js';

test('drawn live wallpapers move', async () => {
  const tv = await openLauncher({ settings: { wallpaper: 'f-aurora' } });
  const position = () =>
    tv.page.evaluate(() => [...document.querySelectorAll('#wallpaper .cloud')].map((c) => c.getBoundingClientRect().x));
  const start = await position();
  await wait(2000);
  const end = await position();
  assert.equal(start.length, 4);
  start.forEach((x, i) => assert.ok(Math.abs(end[i] - x) > 30, `cloud ${i} moved ${end[i] - x}px`));
  await tv.close();
});

test('live wallpapers are three gradients; they rest while an app is open', async () => {
  const tv = await openLauncher({ settings: { wallpaper: 'f-sunset' } });
  const state = () =>
    tv.page.evaluate(() => getComputedStyle(document.querySelector('#wallpaper .cloud')).animationPlayState);
  assert.equal(await state(), 'running');
  await tv.press('Enter');
  await wait(500);
  assert.equal(await state(), 'paused');
  await wait(1500);
  assert.equal(await state(), 'running');
  await tv.click('tab:settings');
  await tv.click('category:catWall');
  assert.equal(await tv.count('#settings [data-focus^="wallpaper:f-"]'), 3);
  assert.equal(await tv.count('#settings .play-mark'), 3);
  await tv.close();
});

test('automatic change stays within the kind of the chosen wallpaper', async () => {
  const tv = await openLauncher({ settings: { wallpaper: 'g-dawn', rotate: 'hourly' } });
  // Written by the new page itself: what the old one writes just before a reload, Chrome sometimes loses.
  await tv.page.evaluateOnNewDocument(() => localStorage.setItem('aura.rotation', '{"period":"earlier"}'));
  await tv.page.reload();
  // As long as it takes: a busy computer starts the page slowly.
  const isChanged = async () => (await tv.saved('settings')).wallpaper !== 'g-dawn';
  for (let i = 0; i < 25 && !(await isChanged()); i++) await wait(200);
  assert.equal((await tv.saved('settings')).wallpaper, 'g-sea');
  await tv.close();
});
