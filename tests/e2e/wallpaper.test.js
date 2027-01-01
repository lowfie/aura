import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openLauncher, wait } from './browser.js';

/** The colours of the live wallpaper in some places. */
const colorsOf = (tv) =>
  tv.page.evaluate(() => {
    const canvas = document.querySelector('#wallpaper .flow');
    const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
    return [...Array(40).keys()].map((i) => [...data.slice(i * 5600, i * 5600 + 3)]);
  });
const difference = (a, b) => Math.max(...a.flat().map((value, i) => Math.abs(value - b.flat()[i])));

test('live wallpapers move', async () => {
  const tv = await openLauncher({ settings: { wallpaper: 'f-aurora' } });
  const start = await colorsOf(tv);
  await wait(2000);
  assert.ok(difference(start, await colorsOf(tv)) > 15);
  await tv.close();
});

test('live wallpapers are three gradients; they rest while an app is open', async () => {
  const tv = await openLauncher({ settings: { wallpaper: 'f-sunset' } });
  const isMoving = async () => {
    const start = await colorsOf(tv);
    await wait(400);
    return difference(start, await colorsOf(tv)) > 0;
  };
  assert.equal(await isMoving(), true);
  await tv.press('Enter');
  await wait(500);
  assert.equal(await isMoving(), false);
  await wait(1500);
  assert.equal(await isMoving(), true);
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
