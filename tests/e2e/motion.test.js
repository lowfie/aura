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

test('the highlight of the categories does not fly in from the one that was made ready behind the weather', async () => {
  const tv = await openLauncher();
  await tv.click('weather');
  await wait(2300);
  await tv.press('Escape');
  await wait(700);
  const gaps = await tv.page.evaluate(async () => {
    const top = (selector) => document.querySelector(selector).getBoundingClientRect().top;
    const seen = [];
    document.querySelector('[data-focus="tab:settings"]').click();
    for (let i = 0; i < 12; i++) {
      seen.push(Math.round(Math.abs(top('.nav-thumb') - top('.category.active'))));
      await new Promise(requestAnimationFrame);
    }
    return seen;
  });
  assert.ok(Math.max(...gaps) < 2, gaps.join(' '));
  await tv.close();
});

test('what holds much text does not grow under the highlight, and no pane fades', async () => {
  const tv = await openLauncher();
  const styleOf = (selector, name) =>
    tv.page.evaluate((s, n) => getComputedStyle(document.querySelector(s))[n], selector, name);
  await tv.pressUntil('ArrowUp', 'input:');
  await tv.pressUntil('ArrowRight', 'weather');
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

const WINDOWS = {
  'the weather': ['weather', '.weather-glass'],
  'a menu': ['bar:inputs', '#menu .card'],
  'the running apps': [null, '.running-apps'],
};
for (const [name, [opener, content]] of Object.entries(WINDOWS)) {
  test(`${name} closes softly`, async () => {
    const tv = await openLauncher();
    await (opener ? tv.click(opener) : tv.press('Escape'));
    await wait(1200);
    const seen = await tv.page.evaluate(async (selector) => {
      const opacities = [];
      document.body.dispatchEvent(new KeyboardEvent('keydown', { keyCode: 461, bubbles: true }));
      for (let element; (element = document.querySelector(selector));) {
        opacities.push(Number(getComputedStyle(element).opacity));
        await new Promise(requestAnimationFrame);
      }
      return opacities;
    }, content);
    assert.ok(seen[0] > 0.8, `gone at once: ${seen[0]}`);
    assert.ok(seen.filter((opacity) => opacity > 0.05 && opacity < 0.95).length > 2, seen.join(' '));
    assert.equal(Math.round(seen[seen.length - 1] * 10), 0);
    await tv.close();
  });
}
