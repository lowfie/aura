/** How much moves, the light from the app, and the highlight that glides. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openLauncher, wait } from './browser.js';

const motionOf = (tv) => tv.page.evaluate(() => document.querySelector('#live').dataset.motion);

/** From now on the browser shows about 15 pictures a second, like a TV that cannot keep up. */
const makeSlow = (tv) =>
  tv.page.evaluate(() => {
    window.requestAnimationFrame = (callback) => setTimeout(() => callback(performance.now()), 66);
  });

async function slide(tv, times) {
  for (let i = 0; i < times; i++) {
    await tv.click((await tv.screen()) === 'main' ? 'tab:apps' : 'tab:main');
    await wait(600);
  }
}

test('settings from before, with smooth animations, now follow the TV', async () => {
  const tv = await openLauncher({ settings: { motion: 'full' } });
  assert.equal(await motionOf(tv), 'rich');
  await tv.click('tab:settings');
  await tv.click('category:catLook');
  assert.equal(await tv.page.evaluate(() => document.querySelector('[data-focus="motion"]').dataset.value), 'auto');
  await tv.close();
});

test('a TV that cannot keep up gets calmer by itself', async () => {
  const tv = await openLauncher({ settings: { holiday: 'newYear' } });
  await slide(tv, 2);
  assert.equal(await motionOf(tv), 'rich');
  await makeSlow(tv);
  // On a busy computer even the slides before were slow, and then it takes fewer of these.
  for (let i = 0; i < 4 && (await motionOf(tv)) === 'rich'; i++) await slide(tv, 1);
  assert.equal(await motionOf(tv), 'calm');
  assert.equal(await tv.count('.holiday-particles'), 0);
  assert.ok((await tv.count('.garland')) > 0, 'the decorations that stand still stay');
  assert.deepEqual(tv.errors, []);
  await tv.close();
});

test('animations chosen by hand stay, however slow the TV is', async () => {
  const tv = await openLauncher({ settings: { motion: 'rich' } });
  await makeSlow(tv);
  await slide(tv, 5);
  assert.equal(await motionOf(tv), 'rich');
  await tv.close();
});

test('a light in the colour of the app follows the highlight', async () => {
  const tv = await openLauncher();
  const light = () =>
    tv.page.evaluate(() => {
      const element = document.querySelector('.light.on');
      if (!element) return null;
      const box = element.getBoundingClientRect();
      const [r, g, b] = element.getContext('2d').getImageData(32, 32, 1, 1).data;
      return { x: box.x + box.width / 2, color: [r, g, b] };
    });
  const tileX = () =>
    tv.page.evaluate(() => {
      const { x, width } = document.querySelector('.tile.focus').getBoundingClientRect();
      return x + width / 2;
    });
  await wait(300);
  const first = await light();
  assert.ok(Math.abs(first.x - (await tileX())) < 2, `light at ${first.x}`);
  await tv.press('ArrowRight');
  await wait(500);
  const second = await light();
  assert.ok(Math.abs(second.x - (await tileX())) < 2, `light at ${second.x}`);
  assert.notDeepEqual(second.color, first.color);
  await tv.click('tab:main');
  await tv.pressUntil('ArrowUp', 'tab:');
  await wait(300);
  assert.equal(await light(), null, 'nothing shines when no tile is highlighted');
  await tv.close();
});

test('the light can be switched off', async () => {
  const tv = await openLauncher({ settings: { ambient: false } });
  await wait(300);
  assert.equal(await tv.count('.light.on'), 0);
  await tv.close();
});

test('the highlight of the categories glides to the chosen one', async () => {
  const tv = await openLauncher();
  await tv.click('tab:settings');
  await wait(500);
  const gap = () =>
    tv.page.evaluate(() => {
      const thumb = document.querySelector('.nav-thumb').getBoundingClientRect();
      const category = document.querySelector('.category.active').getBoundingClientRect();
      return Math.max(Math.abs(thumb.y - category.y), Math.abs(thumb.height - category.height));
    });
  assert.ok((await gap()) < 2);
  await tv.pressUntil('ArrowLeft', 'category:');
  await tv.press('ArrowDown', 'ArrowDown');
  await wait(700);
  assert.ok((await gap()) < 2);
  await tv.close();
});

test('what holds much text does not grow under the highlight, and no whole screen or pane fades', async () => {
  const tv = await openLauncher();
  const styleOf = (selector, name) =>
    tv.page.evaluate((s, n) => getComputedStyle(document.querySelector(s))[n], selector, name);
  await tv.click('weather');
  await wait(700);
  assert.equal(await styleOf('#main', 'opacity'), '0');
  assert.doesNotMatch(await styleOf('#main', 'transitionProperty'), /opacity/);
  await tv.press('Escape');
  assert.equal(await tv.focusedKey(), 'weather');
  await wait(400);
  assert.equal(await styleOf('.weather.focus', 'transform'), 'none');

  await tv.click('tab:settings');
  await tv.click('category:catWeather');
  const fades = await tv.page.evaluate(() =>
    document
      .querySelector('.pane-body')
      .getAnimations()
      .some((animation) => animation.effect.getKeyframes().some((frame) => frame.opacity !== undefined)),
  );
  assert.equal(fades, false);
  await tv.press('ArrowRight');
  await wait(400);
  assert.equal(await styleOf('#settings .line.focus', 'transform'), 'none');
  await tv.close();
});
