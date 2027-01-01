import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openLauncher, wait } from './browser.js';

const shown = (tv) => tv.page.evaluate(() => document.querySelector('#main .holiday-figures')?.dataset.holiday ?? null);

const DATES = {
  '2026-12-09T12:00': null,
  '2026-12-31T12:00': 'newYear',
  '2027-01-14T12:00': 'newYear',
  '2027-01-15T12:00': null,
  '2027-03-08T12:00': 'womensDay',
};
for (const [date, holiday] of Object.entries(DATES)) {
  test(`by date: ${date.slice(0, 10)} is ${holiday ?? 'an ordinary day'}`, async () => {
    const tv = await openLauncher({ settings: { holiday: 'auto' }, date });
    assert.equal(await shown(tv), holiday);
    await tv.close();
  });
}

test('the pointer plays with the snowman and the garland, OK still launches apps', async () => {
  const tv = await openLauncher({ settings: { holiday: 'newYear' } });
  const clickAt = async (selector) => {
    const { x, y } = await tv.page.evaluate((s) => {
      const box = document.querySelector(s).getBoundingClientRect();
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    }, selector);
    await tv.page.mouse.click(x, y);
  };
  const headY = () =>
    tv.page.evaluate(() => document.querySelector('#main [data-part="head"]').getBoundingClientRect().y);
  const before = await headY();
  await clickAt('.holiday-figure');
  await wait(2000);
  assert.ok((await headY()) > before + 60, 'the head lies on the ground');
  await wait(2900);
  assert.ok(Math.abs((await headY()) - before) < 6, 'the snowman is whole again');
  await clickAt('.garland-bulb');
  assert.equal(await tv.page.evaluate(() => document.querySelector('.garland').dataset.mode), 'twinkle');
  assert.deepEqual(await tv.launched(), []);
  await tv.press('Enter');
  await wait(500);
  assert.deepEqual(await tv.launched(), ['youtube']);
  assert.deepEqual(tv.errors, []);
  await tv.close();
});

test('off means off; another holiday can be chosen by hand', async () => {
  const tv = await openLauncher({ settings: { holiday: 'off' }, date: '2026-12-31T12:00' });
  assert.equal(await shown(tv), null);
  await tv.click('tab:settings');
  await tv.click('category:catHolidays');
  await tv.click('holiday:halloween');
  await tv.click('tab:main');
  assert.equal(await shown(tv), 'halloween');
  assert.equal(await tv.count('#holiday .holiday-particles'), 1);
  await tv.close();
});

const FIGURES = ['newYear', 'valentine', 'defender', 'womensDay', 'cosmonautics', 'victory', 'knowledge', 'halloween'];
test('every figure plays when it is clicked and comes back to its place', { concurrency: 4 }, async (t) => {
  const play = async (holiday) => {
    const tv = await openLauncher({ settings: { holiday } });
    const figures = () =>
      tv.page.evaluate(() =>
        [...document.querySelectorAll('#main .holiday-figure')].map((figure) => {
          const { x, y } = figure.getBoundingClientRect();
          return { x, y, isVisible: getComputedStyle(figure).visibility === 'visible' };
        }),
      );
    const running = () =>
      tv.page.evaluate(
        () =>
          document
            .getAnimations()
            .filter((a) => !(a instanceof CSSAnimation) && a.effect.target.closest('.holiday-figure')).length,
      );
    const before = await figures();
    for (const { x, y } of before) await tv.page.mouse.click(x + 100, y + 110);
    await wait(400);
    assert.ok((await running()) >= before.length, 'something moves');
    await wait(7600);
    assert.equal(await running(), 0);
    assert.equal(await tv.count('.flying'), 0);
    assert.deepEqual(await figures(), before);
    assert.deepEqual(tv.errors, []);
    await tv.close();
  };
  await Promise.all(FIGURES.map((holiday) => t.test(holiday, () => play(holiday))));
});

test('a holiday and a wallpaper that no longer exist are replaced', async () => {
  const tv = await openLauncher({
    settings: { holiday: 'russiaDay', wallpaper: 'earth-blue' },
    date: '2026-06-12T12:00',
  });
  assert.equal(await shown(tv), null);
  await tv.click('tab:settings');
  await tv.click('category:catWall');
  assert.equal(await tv.count('[data-focus="wallpaper:haze"] .check-mark'), 1);
  assert.deepEqual(tv.errors, []);
  await tv.close();
});

test('snow slides off the highlighted tile little by little and grows back', async () => {
  const tv = await openLauncher({ settings: { holiday: 'newYear' } });
  /** How much snow lies on the second tile. */
  const snow = () =>
    tv.page.evaluate(() => {
      const canvas = document.querySelectorAll('#main .tile-card')[1].querySelector('.holiday-cover');
      const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
      return data.reduce((sum, value, i) => sum + (i % 4 === 3 ? value / 255 : 0), 0);
    });
  const first = await snow();
  await wait(6000);
  const before = await snow();
  assert.ok(before > 500 && first < before * 0.4, `it grows slowly: ${first}, then ${before}`);
  await tv.press('ArrowRight');
  await wait(60);
  const soon = await snow();
  assert.ok(soon > before * 0.25 && soon < before, `after a moment ${soon} of ${before}`);
  await wait(1700);
  assert.ok((await snow()) < before * 0.05, 'then nothing is left');
  await tv.press('ArrowLeft');
  await wait(5000);
  assert.ok((await snow()) > before * 0.15, 'new snow has fallen');
  await tv.close();
});

test('the corner of the tabs wears something for each holiday, and nothing without one', async () => {
  const tv = await openLauncher({ settings: { holiday: 'newYear' } });
  const hats = new Set();
  await tv.click('tab:settings');
  await tv.click('category:catHolidays');
  for (const holiday of FIGURES) {
    await tv.click(`holiday:${holiday}`);
    assert.equal(await tv.count('.holiday-hat svg'), 1);
    hats.add(await tv.page.evaluate(() => document.querySelector('.holiday-hat').innerHTML));
  }
  assert.equal(hats.size, FIGURES.length);
  await tv.click('holiday:off');
  assert.equal(await tv.count('.holiday-hat'), 0);
  await tv.close();
});

test('on a slow TV the snow gives way to the launcher in two steps', async () => {
  const tv = await openLauncher({ settings: { holiday: 'newYear' } });
  await tv.page.evaluateOnNewDocument(() => {
    const request = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (run) => request(() => request(run)); // 30 frames a second
  });
  await tv.page.reload();
  const lightness = () => tv.page.evaluate(() => document.querySelector('#holiday-front canvas').dataset.lightness);
  await wait(8000);
  assert.equal(await lightness(), undefined);
  await wait(9000);
  assert.equal(await lightness(), '2');
  assert.deepEqual(tv.errors, []);
  await tv.close();
});
