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
        main: style('#main').opacity,
      };
    });
  await tv.click('weather');
  await wait(1200);
  assert.deepEqual(await look(), { isSame: true, main: '0' });
  await tv.press('Escape');
  await wait(600);
  assert.deepEqual(await look(), { isSame: false, main: '1' });
  await tv.close();
});
