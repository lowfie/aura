/** The page behind the weather widget. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openLauncher, wait } from './browser.js';

const PARTS = { '.weather-day': 10, '.weather-hours > div': 12, '.weather-cards > .weather-card': 8 };

for (const settings of [{}, { lang: 'en', theme: 'light', units: 'f' }]) {
  test(`shows everything, and nothing is cut off: ${JSON.stringify(settings)}`, async () => {
    const tv = await openLauncher({ settings });
    await tv.click('weather');
    await wait(1500);
    for (const [selector, count] of Object.entries(PARTS)) assert.equal(await tv.count(selector), count, selector);
    const cut = await tv.page.evaluate(() =>
      [...document.querySelectorAll('.weather-card, .weather-day > *, .weather-hours > div')]
        .filter(
          (e) =>
            e.scrollWidth > e.clientWidth + 1 ||
            e.scrollHeight > e.clientHeight + 2 ||
            e.getBoundingClientRect().bottom > 1080,
        )
        .map((e) => `${e.className} ${e.textContent}`),
    );
    assert.deepEqual(
      cut.filter((text) => !text.startsWith('dimmed-value') && text.trim()),
      [],
    );
    assert.doesNotMatch(await tv.text('.weather-page'), /NaN|undefined|Infinity/);
    await tv.press('Escape');
    assert.equal(await tv.focusedKey(), 'weather');
    assert.equal(await tv.screen(), 'main');
    assert.deepEqual(tv.errors, []);
    await tv.close();
  });
}

test('the window is glass like the panels, and the main screen makes room for it', async () => {
  const tv = await openLauncher();
  const look = () =>
    tv.page.evaluate(() => {
      const style = (selector) => getComputedStyle(document.querySelector(selector));
      const glass = document.querySelector('.weather-glass');
      return {
        isSame: !!glass && style('.weather-glass').backgroundColor === style('#main .weather').backgroundColor,
        isMainInView: document.querySelector('#main').getBoundingClientRect().right > 100,
      };
    });
  await tv.click('weather');
  await wait(1200);
  assert.deepEqual(await look(), { isSame: true, isMainInView: false });
  await tv.press('Escape');
  await wait(600);
  assert.deepEqual(await look(), { isSame: false, isMainInView: true });
  await tv.close();
});

test('the window goes back into the widget, and its text has gone before the main screen shows up', async () => {
  const tv = await openLauncher();
  await tv.click('weather');
  await wait(1500);
  const frames = await tv.page.evaluate(async () => {
    const box = (selector) => document.querySelector(selector).getBoundingClientRect().toJSON();
    const opacity = (element) => Number(getComputedStyle(element).opacity);
    const seen = [];
    document.body.dispatchEvent(new KeyboardEvent('keydown', { keyCode: 461, bubbles: true }));
    while (document.querySelector('.weather-glass')) {
      const texts = Array.from(document.querySelectorAll('.weather-page .in'), opacity);
      const main = opacity(document.querySelector('#main'));
      seen.push({ text: Math.max(...texts), main, left: box('#main').left, glass: box('.weather-glass') });
      await new Promise(requestAnimationFrame);
    }
    return { seen, widget: box('#main .weather') };
  });
  const { seen, widget } = frames;
  assert.ok(seen.length > 10, `${seen.length} frames`);
  for (const { text, main, left } of seen) {
    assert.ok(Math.min(text, main) < 0.2, `text ${text} on the main screen ${main}`);
    assert.equal(left, 0, 'the main screen does not slide');
  }
  const last = seen[seen.length - 1].glass;
  for (const side of ['left', 'top', 'right', 'bottom']) {
    assert.ok(Math.abs(last[side] - widget[side]) < 3, `${side}: ${last[side]}, the widget ${widget[side]}`);
  }
  await tv.close();
});
