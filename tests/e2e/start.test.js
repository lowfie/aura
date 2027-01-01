/** Starting, coming back from an app, and what has to survive a TV that is switched off at any moment. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openLauncher, wait } from './browser.js';

/** Starts again with an empty localStorage, as when the TV was switched off before it was written. */
async function restartWithoutStorage(tv) {
  await tv.page.evaluateOnNewDocument(() => localStorage.clear());
  await tv.page.reload();
  await wait(1800);
}

test('hidden apps, favorites and settings survive the loss of the quick storage', async () => {
  const tv = await openLauncher();
  await tv.click('tab:settings');
  await tv.click('opacity:opHigh');
  await tv.click('category:catApps');
  await tv.click('app:okko_default');
  await tv.click('app:plex_default');
  await wait(300);
  await restartWithoutStorage(tv);
  assert.deepEqual((await tv.saved('layout')).hidden, ['okko_default', 'plex_default']);
  assert.equal((await tv.saved('settings')).opacity, 'opHigh');
  assert.equal(await tv.count('#apps [data-focus="okko_default"]'), 0);
  assert.equal(await tv.count('#main [data-focus="okko_default"]'), 0);
  assert.deepEqual(tv.errors, []);
  await tv.close();
});

test('an older second copy does not undo what is newer', async () => {
  const tv = await openLauncher();
  await tv.click('tab:settings');
  await tv.click('opacity:opHigh');
  await wait(200);
  await tv.click('opacity:opLow');
  await wait(300);
  await tv.page.reload();
  await wait(1800);
  assert.equal((await tv.saved('settings')).opacity, 'opLow');
  await tv.close();
});

test('the launcher is covered until it is painted, and again while it is away', async () => {
  const tv = await openLauncher();
  await wait(800);
  const isOpen = () => tv.page.evaluate(() => document.querySelector('#cover').classList.contains('off'));
  const setHidden = (isHidden) =>
    tv.page.evaluate((value) => {
      Object.defineProperty(document, 'hidden', { value, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    }, isHidden);
  assert.equal(await isOpen(), true);
  await setHidden(true);
  assert.equal(await isOpen(), false);
  await setHidden(false);
  await wait(1500);
  assert.equal(await isOpen(), true);
  assert.equal(await tv.focusedKey(), 'youtube_default');
  await tv.close();
});

test('on the way back the wallpaper is there first, and gone when the launcher is open', async () => {
  const tv = await openLauncher();
  await wait(800);
  const steps = await tv.page.evaluate(async () => {
    const setHidden = (value) => {
      Object.defineProperty(document, 'hidden', { value, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    };
    const look = () => ({
      hasWallpaper: document.querySelector('#cover-picture.on') !== null,
      isOpen: document.querySelector('#cover').classList.contains('off'),
    });
    const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    setHidden(true);
    const away = look();
    setHidden(false);
    const atOnce = look();
    await pause(2000);
    return { away, atOnce, later: look(), pictures: document.querySelectorAll('#cover-picture').length };
  });
  assert.deepEqual(steps.away, { hasWallpaper: false, isOpen: false });
  assert.deepEqual(steps.atOnce, { hasWallpaper: true, isOpen: false });
  assert.deepEqual(steps.later, { hasWallpaper: false, isOpen: true });
  assert.equal(steps.pictures, 0);
  assert.deepEqual(tv.errors, []);
  await tv.close();
});

test('the launcher opens even when Home Chooser is missing', async () => {
  const tv = await openLauncher({ query: '?hcmock=absent' });
  await wait(3000);
  assert.equal(await tv.page.evaluate(() => getComputedStyle(document.querySelector('#cover')).opacity), '0');
  await tv.close();
});

test('started out of view, the launcher stays covered until it is opened', async () => {
  const tv = await openLauncher();
  await tv.page.evaluateOnNewDocument(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
  });
  await tv.page.reload();
  await wait(2500);
  const isOpen = () => tv.page.evaluate(() => document.querySelector('#cover').classList.contains('off'));
  assert.equal(await isOpen(), false);
  await tv.page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: false, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await wait(1500);
  assert.equal(await isOpen(), true);
  await tv.close();
});

test('the page is emptied before an app comes, and is back when none does', async () => {
  const tv = await openLauncher();
  await wait(800);
  const isEmpty = () => tv.page.evaluate(() => document.body.classList.contains('unpainted'));
  assert.equal(await isEmpty(), false);
  await tv.press('Enter');
  await wait(600);
  assert.equal(await isEmpty(), true);
  await wait(6000);
  assert.equal(await isEmpty(), false);
  assert.equal(await tv.page.evaluate(() => document.querySelector('#cover').classList.contains('off')), true);
  assert.equal(await tv.focusedKey(), 'youtube_default');
  await tv.close();
});

for (const [motion, isMoving] of [
  ['full', true],
  ['reduced', false],
]) {
  test(`the tiles ${isMoving ? 'come in one after another' : 'are simply there'} with motion "${motion}"`, async () => {
    const tv = await openLauncher({ settings: { motion } });
    await tv.page.evaluate(() => {
      const animate = Element.prototype.animate;
      window.delays = [];
      Element.prototype.animate = function (frames, options) {
        if (this.matches('#main .tile-card')) window.delays.push(options.delay);
        return animate.call(this, frames, options);
      };
      for (const value of [true, false]) {
        Object.defineProperty(document, 'hidden', { value, configurable: true });
        document.dispatchEvent(new Event('visibilitychange'));
      }
    });
    await wait(2500);
    const delays = await tv.page.evaluate(() => window.delays);
    assert.equal(delays.length, isMoving ? 6 : 0);
    assert.ok(delays.every((delay, i) => i === 0 || delay > delays[i - 1]));
    const opacities = await tv.page.evaluate(() =>
      [...document.querySelectorAll('#main .tile-card')].map((card) => getComputedStyle(card).opacity),
    );
    assert.deepEqual(new Set(opacities), new Set(['1']));
    await tv.close();
  });
}

test('the light patch fits its tab even if the font comes late', async () => {
  const tv = await openLauncher();
  const session = await tv.page.createCDPSession();
  await session.send('Network.enable');
  await session.send('Network.setCacheDisabled', { cacheDisabled: true });
  await session.send('Fetch.enable', { patterns: [{ urlPattern: '*.woff2' }] });
  session.on('Fetch.requestPaused', ({ requestId }) =>
    setTimeout(() => session.send('Fetch.continueRequest', { requestId }), 1000),
  );
  const widths = () =>
    tv.page.evaluate(() => ['.tab.active', '.tab-thumb.on'].map((s) => document.querySelector(s).offsetWidth));
  const loaded = tv.page.reload(); // ends when the font is there
  await wait(700);
  const [early] = await widths();
  await loaded;
  await wait(700);
  const [tab, thumb] = await widths();
  assert.notEqual(tab, early, 'the font was there from the start, so nothing was checked');
  assert.equal(thumb, tab);
  await tv.close();
});
