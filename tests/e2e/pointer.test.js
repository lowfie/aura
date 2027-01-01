import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { openLauncher, wait } from './browser.js';

let tv;
before(async () => {
  tv = await openLauncher();
});
after(() => tv.close());

async function center(key) {
  return tv.page.evaluate((k) => {
    const { x, y, width, height } = document
      .querySelector(`#main [data-focus="${k}"] .tile-art`)
      .getBoundingClientRect();
    return { x: x + width / 2, y: y + height / 2 };
  }, key);
}
const favorites = async () => (await tv.saved('layout')).favorites;

test('dragging a favorite changes the order and launches nothing', async () => {
  const before = await favorites();
  const from = await center(before[0]);
  const to = await center(before[3]);
  await tv.page.mouse.move(from.x, from.y);
  await tv.page.mouse.down();
  for (let i = 1; i <= 30; i++) {
    await tv.page.mouse.move(from.x + ((to.x - from.x) * i) / 30, from.y);
    await wait(30);
  }
  await wait(250);
  await tv.page.mouse.move(to.x + 5, to.y);
  await tv.page.mouse.up();
  await wait(300);
  assert.deepEqual((await favorites()).slice(0, 4), [before[1], before[2], before[3], before[0]]);
  assert.deepEqual(await tv.launched(), []);
  assert.equal(await tv.focusedKey(), before[0]);
  assert.equal(await tv.count('.tile.moving'), 0);
});

test('a long press opens the menu of the app', async () => {
  const { x, y } = await center('youtube_default');
  await tv.page.mouse.move(x, y);
  await tv.page.mouse.down();
  await wait(650);
  await tv.page.mouse.up();
  assert.equal(await tv.count('#menu.on'), 1);
  await tv.press('Escape');
});

test('the right button opens the menu of what is under the pointer, wherever the keys have been', async () => {
  const [first] = await favorites();
  const { x, y } = await center(first);
  await tv.page.mouse.move(x, y);
  await tv.press('ArrowRight');
  assert.notEqual(await tv.focusedKey(), first);
  await tv.page.mouse.click(x, y, { button: 'right' });
  await wait(300);
  const title = await tv.page.evaluate(
    (key) => document.querySelector(`#main [data-focus="${key}"]`).textContent,
    first,
  );
  assert.ok((await tv.text('#menu')).includes(title.trim()), `the menu is not of ${title}`);
  await tv.press('Escape');
});

test('a click launches the app', async () => {
  const { x, y } = await center('kinopoisk_default');
  await tv.page.mouse.click(x, y);
  await wait(500);
  assert.deepEqual(await tv.launched(), ['kinopoisk']);
});

const middleOf = (key) =>
  tv.page.evaluate((k) => {
    const { x, y, width, height } = document.querySelector(`#stage [data-focus="${k}"]`).getBoundingClientRect();
    return [x + width / 2, y + height / 2];
  }, key);
const scrollOf = (selector) => tv.page.evaluate((s) => document.querySelector(s).style.transform, selector);

test('the page keeps still under the pointer; the wheel scrolls it', async () => {
  await tv.click('tab:apps');
  await wait(600);
  const start = await scrollOf('#apps .scroller');
  await tv.page.mouse.move(960, 500);
  await tv.page.mouse.move(960, 1060, { steps: 8 });
  assert.equal(await scrollOf('#apps .scroller'), start);
  await tv.page.mouse.wheel({ deltaY: 100 });
  await wait(600);
  assert.notEqual(await scrollOf('#apps .scroller'), start);
});

test('after a key the highlight ignores a shaking pointer, but not a real movement', async () => {
  await tv.page.mouse.move(960, 500, { steps: 4 });
  await tv.press('ArrowLeft');
  const key = await tv.focusedKey();
  for (const x of [975, 950, 990, 965]) await tv.page.mouse.move(x, 505);
  assert.equal(await tv.focusedKey(), key);
  const other = await tv.page.evaluate(() =>
    [...document.querySelectorAll('#apps .tile')]
      .find((tile) => !tile.classList.contains('focus') && tile.getBoundingClientRect().left > 1400)
      .getAttribute('data-focus'),
  );
  const target = await tv.page.evaluate((k) => {
    const { x, y } = document.querySelector(`#apps [data-focus="${k}"]`).getBoundingClientRect();
    return [x + 130, Math.max(200, y + 80)];
  }, other);
  await tv.page.mouse.move(...target, { steps: 6 });
  assert.notEqual(await tv.focusedKey(), key);
});

test('a key first brings a highlight that was scrolled away back to the pointer', async () => {
  await tv.click('tab:main');
  await tv.click('tab:apps');
  await wait(600);
  await tv.press('ArrowDown', 'ArrowUp');
  await tv.page.evaluate(() => (document.querySelector('#apps .scroller').style.transition = 'none'));
  await tv.page.mouse.move(700, 300, { steps: 6 });
  const far = await tv.page.evaluate(() => {
    document.querySelector('#apps .scroller').style.transform = 'translate3d(0, -900px, 0)';
    return document.querySelector('.focus').getBoundingClientRect().bottom;
  });
  assert.ok(far < 136, `the highlight is out of view, at ${far}`);
  await tv.press('ArrowDown');
  const top = await tv.page.evaluate(() => document.querySelector('.focus').getBoundingClientRect().top);
  assert.ok(top > 100 && top < 1080, `the highlight is at ${top}`);
});

test('the pointer crosses categories without opening them, a click opens one', async () => {
  await tv.click('tab:settings');
  await wait(600);
  const active = () => tv.page.evaluate(() => document.querySelector('.category.active').dataset.focus);
  const first = await active();
  await tv.page.mouse.move(...(await middleOf('category:catClock')), { steps: 5 });
  assert.equal(await tv.focusedKey(), 'category:catClock');
  assert.equal(await active(), first);
  await tv.page.mouse.click(...(await middleOf('category:catClock')));
  assert.equal(await active(), 'category:catClock');
});

test('an arrow that is held down does not leave the screen', async () => {
  await tv.click('tab:main');
  await wait(600);
  const screen = await tv.page.evaluate(async () => {
    for (let i = 0; i < 14; i++) {
      document.dispatchEvent(new KeyboardEvent('keydown', { keyCode: 39, repeat: i > 0, bubbles: true }));
      await new Promise((resolve) => setTimeout(resolve, 120));
    }
    return document.querySelector('#live').dataset.screen;
  });
  assert.equal(screen, 'main');
  await tv.press('ArrowRight');
  assert.equal(await tv.screen(), 'apps');
});

test('no errors in the page', () => assert.deepEqual(tv.errors, []));
