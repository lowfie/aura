import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { openLauncher, wait } from './browser.js';

/** The first preview comes after the slide. */
const OPENING_MS = 900;

let tv;
before(async () => {
  tv = await openLauncher();
  await tv.click('tab:settings');
  await wait(OPENING_MS);
});
after(() => tv.close());

/** The preview is drawn a moment after the highlight has moved. */
const PREVIEW_MS = 400;

/** The same data attribute on the real screen and on the preview. */
const liveAndPreview = async (name) => {
  await wait(PREVIEW_MS);
  return tv.page.evaluate(
    (n) => ['#settings', '#preview canvas'].map((s) => document.querySelector(s).dataset[n]),
    name,
  );
};
/** Opens a category from anywhere in the settings and moves to its first control. */
async function openPane(title) {
  await tv.click(`category:${title}`);
  await tv.press('ArrowRight');
}

test('a highlighted option shows in the preview only, until OK', async () => {
  await tv.press('ArrowRight', 'ArrowDown');
  await tv.pressUntil('ArrowRight', 'accent:#34c759');
  await wait(PREVIEW_MS);
  assert.match(await tv.text('.preview-column p'), /OK/);
  assert.equal((await tv.saved('settings')).accent, undefined);
  await tv.press('Enter');
  assert.equal((await tv.saved('settings')).accent, '#34c759');
});

test('left and right leaf through the values of a line; left of the first are the categories', async () => {
  const value = () => tv.text('[data-focus="theme"] .step-value');
  await tv.press('ArrowUp');
  assert.equal(await tv.focusedKey(), 'theme');
  await tv.press('ArrowRight');
  assert.deepEqual(await liveAndPreview('theme'), ['light', 'light']);
  assert.equal(await value(), 'Светлая');
  await tv.press('ArrowRight'); // the last one
  assert.equal(await value(), 'Светлая');
  await tv.press('ArrowLeft');
  assert.deepEqual(await liveAndPreview('theme'), ['dark', 'dark']);
  assert.equal(await tv.focusedKey(), 'theme');
  await tv.press('ArrowLeft');
  assert.equal(await tv.focusedKey(), 'category:catLook');
  await tv.press('ArrowRight', 'Enter', 'Enter'); // OK goes round
  assert.equal(await value(), 'Тёмная');
});

test('the small arrows work with the pointer, on lines and on rows of pictures', async () => {
  const other = await openLauncher();
  await other.click('tab:settings');
  await wait(OPENING_MS);
  const middle = (selector) =>
    other.page.evaluate((s) => {
      const { x, y, width, height } = document.querySelector(s).getBoundingClientRect();
      return [x + width / 2, y + height / 2];
    }, selector);
  await other.page.mouse.click(...(await middle('[data-focus="opacity"] [data-turn="1"]')));
  assert.equal((await other.saved('settings')).opacity, 'opHigh');
  await other.page.mouse.click(...(await middle('[data-focus="opacity"] [data-turn="-1"]')));
  assert.equal((await other.saved('settings')).opacity, 'opMid');
  await other.click('category:catWall');
  await wait(600);
  const before = await middle('[data-focus="wallpaper:haze"]');
  await other.page.mouse.click(...(await middle('.strip-group [data-turn="1"]')));
  await wait(700);
  assert.ok((await middle('[data-focus="wallpaper:haze"]'))[0] < before[0] - 300);
  assert.deepEqual(other.errors, []);
  await other.close();
});

test('the settings are ready before they are opened, and stay ready', async () => {
  const other = await openLauncher();
  await other.until(() => document.querySelectorAll('#settings .category').length === 9);
  await other.page.evaluate(() => (document.querySelector('#settings .sheet').isOld = true));
  await other.click('tab:settings');
  await wait(OPENING_MS);
  await other.click('tab:main');
  await wait(800);
  await other.click('tab:settings');
  assert.ok(await other.page.evaluate(() => document.querySelector('#settings .sheet').isOld));
  await other.close();
});

test('news touches only the part of the screen that it is about', async () => {
  const other = await openLauncher({ settings: { clock: true } });
  const mark = () => {
    for (const part of document.querySelectorAll('#main .tile, #main .dock, #main .devices, #main .clock'))
      part.isOld = true;
  };
  const kept = () =>
    ['.tile', '.dock', '.devices', '.clock'].map((part) => !!document.querySelector(`#main ${part}`).isOld);
  await other.page.evaluate(mark);
  await other.click('tab:settings');
  await other.click('category:catWeather');
  await other.click('weatherStyle:line');
  await other.click('tab:main');
  assert.equal(await other.count('#main .weather.style-line'), 1);
  assert.deepEqual(await other.page.evaluate(kept), [true, true, true, true]);
  await other.close();
});

test('the main screen catches up when the settings are left', async () => {
  const other = await openLauncher();
  await other.click('tab:settings');
  await other.click('category:catWeather');
  await other.click('weatherStyle:hours');
  await other.click('tab:main');
  assert.equal(await other.count('#main .weather.style-hours'), 1);
  await other.close();
});

test('changing an option leaves the other controls in place', async () => {
  const other = await openLauncher();
  await other.click('tab:settings');
  await other.page.evaluate(() => document.querySelectorAll('#settings .line').forEach((line) => (line.isOld = true)));
  await other.click('opacity:opLow');
  const [kept, all] = await other.page.evaluate(() => {
    const lines = [...document.querySelectorAll('#settings .line')];
    return [lines.filter((line) => line.isOld).length, lines.length];
  });
  assert.equal(kept, all);
  await other.close();
});

test('Back leads from a control to its category', async () => {
  await tv.press('Escape');
  assert.equal(await tv.focusedKey(), 'category:catLook');
});

test('wallpaper', async () => {
  await openPane('catWall');
  await tv.press('ArrowRight', 'ArrowRight', 'Enter');
  assert.equal((await tv.saved('settings')).wallpaper, 'lake');
});

test('clock style, font and opacity', async () => {
  await openPane('catClock');
  await tv.pressUntil('ArrowDown', 'clockStyle');
  await tv.press('ArrowRight', 'ArrowRight');
  assert.deepEqual(await liveAndPreview('clock'), ['stacked', 'stacked']);
  await tv.pressUntil('ArrowDown', 'clockFont');
  await tv.press('ArrowRight');
  await tv.pressUntil('ArrowDown', 'clockOpacity');
  await tv.press('ArrowRight');
  assert.equal((await tv.saved('settings')).clockOpacity, 80);
  assert.ok((await tv.saved('settings')).clockFont);
});

test('hiding an app', async () => {
  await openPane('catApps');
  await wait(PREVIEW_MS);
  const picture = () => tv.page.evaluate(() => document.querySelector('#preview canvas').toDataURL());
  const before = await picture();
  assert.equal(await tv.focusedKey(), 'app:youtube_default');
  await tv.press('Enter');
  assert.deepEqual((await tv.saved('layout')).hidden, ['youtube_default']);
  await wait(PREVIEW_MS);
  assert.notEqual(await picture(), before);
});

test('weather formats all draw', async () => {
  await openPane('catWeather');
  for (const style of ['hours', 'details', 'line', 'minimal', 'full']) {
    await tv.click(`weatherStyle:${style}`);
    await wait(PREVIEW_MS);
    assert.equal(await tv.page.evaluate(() => document.querySelector('#preview canvas').dataset.weather), style);
  }
  assert.ok((await tv.text('#main .temperature')).startsWith('−3'));
});

test('city search', async () => {
  await tv.pressUntil('ArrowDown', 'city-search');
  await tv.press('Enter');
  await tv.page.keyboard.type('Тверь');
  await tv.press('Enter');
  await wait(300);
  assert.equal(await tv.focusedKey(), 'city:0');
  await tv.press('Enter');
  assert.match((await tv.saved('settings')).city.name, /^Тверь/);
});

test('cities come while the name is typed, also those that the service knows only by a Latin name', async () => {
  const other = await openLauncher();
  await other.press('ArrowRight'); // until the first press the highlight does not stay
  await other.click('tab:settings');
  await other.click('category:catWeather');
  await other.click('city-search');
  const line = (index) => other.text(`#settings [data-focus="city:${index}"]`);
  const typed = () => other.page.evaluate(() => document.querySelector('.search input').value);
  const shows = (text) =>
    other.page.waitForFunction((t) => document.querySelector('.pane').textContent.includes(t), {}, text);

  await other.page.keyboard.type('мурманск', { delay: 30 });
  await shows('Мурманские Ворота');
  assert.equal(await line(0), 'Мурманск, Мурманская Область, Россия');
  assert.equal(await other.focusedKey(), 'city-search');
  assert.equal(await typed(), 'мурманск');
  const { y, pane } = await other.page.evaluate(() => ({
    y: document.querySelector('.search').getBoundingClientRect().y,
    pane: document.querySelector('.pane').getBoundingClientRect().y,
  }));
  assert.ok(y - pane < 60, 'the keyboard of the TV leaves room only at the top');

  await other.page.keyboard.type('юю');
  await shows('Ничего не найдено');
  assert.equal(await other.count('#settings [data-focus="city:0"]'), 0);
  for (let i = 0; i < 2; i++) await other.page.keyboard.press('Backspace');
  await shows('Мурманские Ворота');

  // An arrow leads from the field to what was found.
  await other.press('ArrowDown');
  assert.equal(await other.focusedKey(), 'city:0');
  await other.press('Enter');
  assert.equal((await other.saved('settings')).city.lat, 68.98);

  await other.click('tab:main');
  await wait(700);
  await other.click('tab:settings');
  assert.equal(await typed(), '', 'the next time it starts anew');
  assert.match(await line(0), /^Москва/);
  assert.deepEqual(other.errors, []);
  await other.close();
});

test('language and reset', async () => {
  await openPane('catSystem');
  await tv.press('ArrowRight');
  assert.equal(await tv.text('#settings h1'), 'Settings');
  await tv.pressUntil('ArrowDown', 'reset');
  await tv.press('Enter');
  assert.equal((await tv.saved('settings')).lang, 'en');
  await tv.press('Enter');
  assert.equal((await tv.saved('settings')).lang, 'ru');
  assert.equal((await tv.saved('layout')).favorites.length, 6);
});

test('no errors in the page', () => assert.deepEqual(tv.errors, []));

test('the light theme reaches every panel', async () => {
  const tv = await openLauncher({ settings: { theme: 'light' } });
  const brightness = (selector) =>
    tv.page.evaluate((s) => {
      const [r, g, b] = getComputedStyle(document.querySelector(s)).backgroundColor.match(/[\d.]+/g);
      return (Number(r) + Number(g) + Number(b)) / 3;
    }, selector);
  for (const panel of ['#bar .tabs', '#main .devices', '#main .weather', '#main .dock', '#toast'])
    assert.ok((await brightness(panel)) > 200, panel);
  await tv.hold('Enter');
  assert.ok((await brightness('#menu .card')) > 200, 'menu');
  await tv.close();
});

test('a slow press works like OK where there is no menu', async () => {
  const tv = await openLauncher();
  await tv.click('tab:settings');
  await tv.click('category:catLook');
  await tv.press('ArrowRight');
  await tv.hold('Enter');
  assert.equal((await tv.saved('settings')).theme, 'light');
  await tv.close();
});

test('hints can be hidden everywhere, and shown again', async () => {
  const tv = await openLauncher();
  const hints = async () => {
    const shown = [await tv.text('#main .drag-hint'), (await tv.count('#apps .hint')) ? 'apps' : ''];
    for (const pane of ['catApps', 'catHolidays']) {
      await tv.click(`category:${pane}`);
      await wait(400);
      shown.push((await tv.count('#settings .pane-body > .hint')) ? pane : '');
    }
    await tv.click('category:catLook');
    await wait(400);
    return shown.filter(Boolean).length;
  };
  const toggle = async () => {
    await tv.click('flag:hideHints');
    await tv.click('tab:main');
    await wait(900);
    await tv.click('tab:settings');
    await wait(600);
  };
  await tv.click('tab:settings');
  await wait(600);
  assert.equal(await hints(), 4);
  await toggle();
  assert.equal((await tv.saved('settings')).hideHints, true);
  assert.equal(await hints(), 0);
  await toggle();
  assert.equal(await hints(), 4);
  assert.deepEqual(tv.errors, []);
  await tv.close();
});
