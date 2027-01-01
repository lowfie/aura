import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { openLauncher } from './browser.js';

const STYLES = ['bold', 'center', 'stacked', 'card', 'outline', 'analog', 'compact'];
const FONTS = ['inter', 'nunito', 'unbounded', 'oswald', 'playfair', 'mono', 'orbitron'];

let tv;
before(async () => {
  tv = await openLauncher({ settings: { clockSize: 'large', devices: 'cards', h24: false, holiday: 'newYear' } });
  await tv.click('tab:settings');
  await tv.click('category:catClock');
});
after(() => tv.close());

/** Parts of the main screen that lie over each other or outside of the screen. */
const collisions = () =>
  tv.page.evaluate(() => {
    const origin = document.querySelector('#main').getBoundingClientRect().left;
    const boxes = ['.clock-digits', '.clock-dial', '.devices', '.weather', '.holiday-figures', '.dock']
      .map((selector) => {
        const element = document.querySelector(`#main ${selector}`);
        if (!element?.offsetWidth) return null;
        // The clock's box is as wide as the screen, its digits are not.
        const range = document.createRange();
        range.selectNodeContents(element);
        const { left, right } = (selector === '.clock-digits' ? range : element).getBoundingClientRect();
        const { top, bottom } = element.getBoundingClientRect();
        // The feet of the figures are meant to sink into the snow on the row of favorites.
        const sunk = selector === '.holiday-figures' ? 30 : 0;
        return { selector, left: left - origin, right: right - origin, top, bottom: bottom - sunk };
      })
      .filter(Boolean);
    const problems = boxes.filter((a) => a.left < 40 || a.right > 1880 || a.bottom > 1080).map((a) => a.selector);
    boxes.forEach((a, i) =>
      boxes.slice(i + 1).forEach((b) => {
        const isApart = a.right <= b.left || b.right <= a.left || a.bottom <= b.top + 2 || b.bottom <= a.top + 2;
        if (!isApart) problems.push(`${a.selector} x ${b.selector}`);
      }),
    );
    return problems;
  });

for (const style of STYLES) {
  test(`nothing overlaps with the large "${style}" clock in any font`, async () => {
    await tv.click(`clockStyle:${style}`);
    for (const font of FONTS) {
      await tv.click(`clockFont:${font}`);
      assert.deepEqual(await collisions(), [], font);
    }
  });
}

test('the small time hides on the main screen, where the big clock is', async () => {
  const other = await openLauncher();
  const opacity = await other.page.evaluate(() => getComputedStyle(document.querySelector('#bar .bar-clock')).opacity);
  assert.equal(opacity, '0');
  await other.close();
});
