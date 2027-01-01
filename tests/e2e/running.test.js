/** The apps running in the background, which Back shows on the main screen. */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { openLauncher, wait } from './browser.js';

const RETURN_MS = 1700;
/** The TV keeps these in the background all the time; they are no apps to close. */
const ALWAYS = ['com.webos.app.home', 'org.aura.launcher', 'com.webos.app.hdmi2', 'com.webos.app.livetv'];

/** Runs a test on a TV where these apps are running, and makes sure that nothing has failed inside. */
const check = (name, apps, run, query) =>
  test(name, async () => {
    const tv = await openLauncher({ query });
    await tv.page.evaluateOnNewDocument(
      (ids) => addEventListener('DOMContentLoaded', () => (HomeChooser.mock.running = ids.map((id) => ({ id })))),
      [...ALWAYS, ...apps],
    );
    await tv.page.reload();
    await wait(1500);
    await run(tv);
    assert.deepEqual(tv.errors, []);
    await tv.close();
  });
const names = (tv) =>
  tv.page.evaluate(() => Array.from(document.querySelectorAll('.running-apps .tile-name'), (name) => name.textContent));
const isOpen = async (tv) => (await tv.count('#menu.on .running-apps')) === 1;
const stillRunning = (tv) =>
  tv.page.evaluate((always) => {
    const ids = HomeChooser.mock.running.map(({ id }) => id);
    return ids.filter((id) => !always.includes(id));
  }, ALWAYS);

// Each has a browser of its own, so they need not wait for each other.
describe('running apps', { concurrency: 3 }, () => {
  check('Back shows them without HDMI and live TV; the one used last is first', ['okko', 'plex'], async (tv) => {
    await tv.press('Escape');
    assert.deepEqual(await names(tv), ['Okko', 'Plex']);
    await tv.press('Escape');
    assert.equal(await isOpen(tv), false, 'a second Back closes the window');
    assert.equal(await tv.focusedKey(), 'youtube_default');

    await tv.press('Escape', 'ArrowRight', 'Enter');
    await wait(RETURN_MS);
    assert.deepEqual(await tv.launched(), ['plex']);
    await tv.press('Escape');
    assert.deepEqual(await names(tv), ['Plex', 'Okko']);
    await tv.press('Escape');

    // Opened with a button of the remote or by voice.
    await tv.page.evaluate(() => {
      const { mock } = HomeChooser;
      mock.running.push({ id: 'spotify' });
      mock.notify('listRunning');
      mock.foreground = { appId: 'spotify' };
      mock.notify('getForegroundApp');
    });
    await wait(300);
    await tv.press('Escape');
    assert.deepEqual(await names(tv), ['Spotify', 'Plex', 'Okko']);
  });

  check('up from a card closes its app; the window stays as long as there are cards', ['okko', 'plex'], async (tv) => {
    await tv.press('Escape', 'ArrowRight', 'ArrowUp', 'Enter');
    assert.deepEqual(await names(tv), ['Okko']);
    assert.equal(await tv.focusedKey(), '0', 'the highlight is on the card before');
    await wait(300);
    assert.deepEqual(await stillRunning(tv), ['okko']);
    await tv.press('ArrowUp', 'Enter');
    assert.equal(await isOpen(tv), false);
    assert.equal(await tv.focusedKey(), 'youtube_default');
    assert.equal(await tv.count('#live.behind'), 0);
    await wait(300);
    assert.deepEqual(await stillRunning(tv), []);
    await tv.press('Escape');
    assert.equal(await tv.focusedKey(), 'tab:main', 'with nothing to show Back leads to the top bar');
  });

  check('an app that the TV does not close is shown again', ['okko', 'plex'], async (tv) => {
    await tv.page.evaluate(() => (HomeChooser.closeApp = () => Promise.reject(new Error('refused'))));
    await tv.press('Escape', 'ArrowUp', 'Enter');
    await wait(300);
    assert.match(await tv.text('#toast'), /Okko/);
    await tv.press('Escape', 'Escape');
    assert.deepEqual((await names(tv)).sort(), ['Okko', 'Plex']);
  });

  for (const query of ['', '?hcmock=absent'])
    check(
      `"Close all" closes everything ${query}`,
      ['youtube', 'twitch'],
      async (tv) => {
        await tv.press('Escape', 'ArrowDown', 'Enter');
        assert.equal(await isOpen(tv), false);
        assert.equal(await tv.count('#main .tile.running'), 0);
        await wait(300);
        assert.deepEqual(await stillRunning(tv), []);
      },
      query,
    );

  const MANY = ['youtube', 'kinopoisk', 'okko', 'ivi', 'plex', 'jellyfin', 'twitch', 'spotify'];
  check('all of them fit on the screen side by side', MANY, async (tv) => {
    await tv.press('Escape');
    await wait(500);
    const cards = await tv.page.evaluate(() =>
      Array.from(document.querySelectorAll('.running-app'), (card) => card.getBoundingClientRect().toJSON()),
    );
    assert.equal(cards.length, MANY.length);
    assert.ok(cards[0].left >= 80 && cards[cards.length - 1].right <= 1840);
    assert.equal(new Set(cards.map(({ top }) => top)).size, 1);
  });

  check('the pointer opens, closes and leaves the window', ['okko', 'ivi', 'plex'], async (tv) => {
    const middle = (selector) =>
      tv.page.evaluate((s) => {
        const { x, y, width, height } = document.querySelector(s).getBoundingClientRect();
        return [x + width / 2, y + height / 2];
      }, selector);
    await tv.press('Escape');
    await wait(400);
    const before = await names(tv);
    const [x, y] = await middle('.running-app:nth-child(3) .tile-art');
    const [, closeY] = await middle('.running-app:nth-child(3) .running-close');
    await tv.page.mouse.move(x - 200, y);
    for (let at = y; at >= closeY; at -= 8) await tv.page.mouse.move(x, at);
    assert.equal(await tv.focusedKey(), '5', 'the way from the card to its button has no gap');
    await tv.page.mouse.click(x, closeY);
    assert.deepEqual(await names(tv), before.slice(0, 2));
    await tv.page.mouse.move(...(await middle('.running-app .tile-art')));
    await tv.page.mouse.down();
    await wait(700);
    assert.equal(await tv.count('.tile.moving'), 0, 'cards cannot be moved');
    await tv.page.mouse.up();
    await wait(RETURN_MS);
    assert.equal((await tv.launched()).length, 1);
    await tv.press('Escape');
    await tv.page.mouse.click(300, 1000);
    assert.equal(await isOpen(tv), false);
  });
});
