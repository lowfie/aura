/** A pointer that rests anywhere, or trembles there, must not make the highlight jump to and fro. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openLauncher, wait } from './browser.js';

/**
 * Runs in the page: leads the pointer along many lines, pixel by pixel, and reports it with the events of a mouse.
 * Gives the places where the highlight does not settle, and those where something far away takes the pointer.
 */
function findUnrest() {
  const still = document.createElement('style');
  still.textContent = '*, *::before, *::after { transition: none !important; animation: none !important }';
  document.head.append(still);
  const problems = new Map();
  let moves = 0;
  const buttonAt = (x, y) => document.elementFromPoint(x, y)?.closest('[data-focus]');
  const rest = (x, y) => {
    const event = { bubbles: true, clientX: x, clientY: y, screenX: ++moves, screenY: 0 };
    document.elementFromPoint(x, y)?.dispatchEvent(new MouseEvent('mousemove', event));
    return document.querySelector('.focus')?.dataset.focus;
  };
  const check = (x, y) => {
    rest(x, y);
    const [first, second] = [rest(x, y), rest(x, y)];
    if (first !== second) problems.set(`${[first, second].sort().join(' and ')} take turns`, [x, y]);
    const button = buttonAt(x, y);
    if (!button) return;
    const box = button.getBoundingClientRect();
    const distance = Math.max(box.left - x, x - box.right, box.top - y, y - box.bottom);
    if (distance > 40) problems.set(`${button.dataset.focus} is far away`, [x, y]);
  };
  for (let x = 20; x < innerWidth; x += 47) for (let y = 1; y < innerHeight; y++) check(x, y);
  for (let y = 20; y < innerHeight; y += 47) for (let x = 1; x < innerWidth; x++) check(x, y);
  still.remove();
  return [...problems].map(([problem, [x, y]]) => `${problem} at ${x}, ${y}`);
}

/** The screens do not depend on each other, so they are checked side by side. */
const SCREENS = {
  'the main screen': async () => {},
  'devices as cards': async (tv) => {
    await tv.click('tab:settings');
    await tv.click('category:catHome');
    await tv.click('devices:cards');
    await tv.click('tab:main');
  },
  'all apps': (tv) => tv.click('tab:apps'),
  'the weather window': (tv) => tv.click('weather'),
  'the colours': async (tv) => {
    await tv.click('tab:settings');
    await tv.click('category:catLook');
  },
  'the clock settings': async (tv) => {
    await tv.click('tab:settings');
    await tv.click('category:catClock');
  },
  'the wallpapers': async (tv) => {
    await tv.click('tab:settings');
    await tv.click('category:catWall');
  },
};

test('the highlight rests with the pointer', { concurrency: 4 }, async (group) => {
  await Promise.all(
    Object.entries(SCREENS).map(([name, open]) =>
      group.test(name, async () => {
        const tv = await openLauncher();
        await open(tv);
        await wait(900);
        assert.deepEqual(await tv.page.evaluate(findUnrest), []);
        assert.deepEqual(tv.errors, []);
        await tv.close();
      }),
    ),
  );
});

test('between two colours a trembling pointer keeps one of them', async () => {
  const tv = await openLauncher();
  await tv.click('tab:settings');
  await tv.click('category:catLook');
  await wait(700);
  const [left, right] = await tv.page.evaluate(() =>
    [...document.querySelectorAll('.dot')].slice(2, 4).map((dot) => {
      const { x, y, width, height } = dot.getBoundingClientRect();
      return { x: x + width / 2, y: y + height / 2, key: dot.dataset.focus };
    }),
  );
  await tv.page.mouse.move(left.x, left.y - 200);
  await tv.page.mouse.move(left.x, left.y, { steps: 5 });
  assert.equal(await tv.focusedKey(), left.key);
  const middle = (left.x + right.x) / 2;
  for (const shift of [-3, 3, -2, 4, -3, 3]) {
    await tv.page.mouse.move(middle + shift, left.y);
    await wait(60);
    assert.equal(await tv.focusedKey(), left.key);
  }
  await tv.page.mouse.move(right.x, right.y);
  assert.equal(await tv.focusedKey(), right.key);
  await tv.close();
});
