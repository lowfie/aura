/** What makes the remote convenient: short ways, nothing lost, nothing done by accident. */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { openLauncher, wait } from './browser.js';

const SLIDE_MS = 700;

/** Runs a test in a launcher of its own and makes sure that nothing has failed inside. */
const check = (name, run, options) =>
  test(name, async () => {
    const tv = await openLauncher(options);
    await run(tv);
    assert.deepEqual(tv.errors, []);
    await tv.close();
  });
const favorites = async (tv) => (await tv.saved('layout')).favorites;

// Each has a browser of its own, so they need not wait for each other.
describe('remote', { concurrency: 3 }, () => {
  check('Back goes between the first tile and the top bar; the settings are around its end', async (tv) => {
    await tv.press('Escape');
    assert.equal(await tv.focusedKey(), 'tab:main');
    await tv.press('Escape');
    assert.equal(await tv.focusedKey(), 'youtube_default');
    await tv.press('Escape');
    await tv.press('ArrowLeft');
    assert.equal(await tv.focusedKey(), 'tab:settings');
    assert.equal(await tv.screen(), 'main');
    await tv.press('ArrowRight');
    assert.equal(await tv.focusedKey(), 'tab:main');
  });

  check('up from a tile leads to the button above it', async (tv) => {
    await tv.press('ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowUp');
    assert.equal(await tv.focusedKey(), 'weather');
    await tv.press('ArrowUp');
    assert.match(await tv.focusedKey(), /^(bar:|tab:settings)/);
    assert.equal(await tv.screen(), 'main');
  });

  check('the weather page leads to its settings; they open there again until Home is pressed', async (tv) => {
    const category = () => tv.page.evaluate(() => document.querySelector('.category.active').dataset.focus);
    await tv.click('weather');
    assert.equal(await tv.focusedKey(), '0');
    await tv.press('ArrowLeft', 'Enter');
    await wait(300);
    assert.deepEqual([await tv.screen(), await category()], ['settings', 'category:catWeather']);
    await tv.press('Escape');
    await wait(SLIDE_MS);
    await tv.click('tab:settings');
    assert.equal(await category(), 'category:catWeather');
    await tv.press('Escape');
    await tv.page.evaluate(() => document.dispatchEvent(new Event('webOSRelaunch')));
    await wait(SLIDE_MS);
    await tv.click('tab:settings');
    assert.equal(await category(), 'category:catLook');
  });

  check(
    'OK leads into a category; arrows arrive at the options that are on',
    async (tv) => {
      await tv.click('tab:settings');
      await tv.click('category:catLook');
      await tv.press('Enter');
      assert.equal(await tv.focusedKey(), 'theme');
      const seen = [];
      for (let i = 0; i < 3; i++) {
        await tv.press('ArrowDown');
        seen.push(await tv.focusedKey());
      }
      assert.deepEqual(seen, ['accent:#bf5af2', 'opacity', 'corners']);
    },
    { settings: { accent: '#bf5af2' } },
  );

  check('Back cancels a move, OK keeps it; the hint stays all the time', async (tv) => {
    const before = await favorites(tv);
    const startMove = async () => {
      await tv.hold('Enter');
      await tv.press('ArrowDown', 'Enter');
    };
    await startMove();
    await wait(3600);
    assert.equal(await tv.count('#toast.on'), 1);
    await tv.press('ArrowRight', 'ArrowRight', 'Escape');
    assert.deepEqual(await favorites(tv), before);
    assert.equal(await tv.count('.tile.moving'), 0);
    assert.equal(await tv.count('#toast.on'), 0);
    assert.equal(await tv.focusedKey(), before[0]);
    await startMove();
    await tv.press('ArrowRight', 'Enter');
    assert.deepEqual((await favorites(tv)).slice(0, 2), [before[1], before[0]]);
  });

  check('after an app is hidden the highlight stays where it was', async (tv) => {
    await tv.click('tab:apps');
    await wait(SLIDE_MS);
    await tv.press('ArrowRight', 'ArrowRight');
    const next = await tv.page.evaluate(() => document.querySelectorAll('#apps .tile')[3].dataset.focus);
    await tv.hold('Enter');
    await tv.press('ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter');
    assert.equal((await tv.saved('layout')).hidden.length, 1);
    assert.equal(await tv.focusedKey(), next);
  });

  check('a menu goes around at its ends', async (tv) => {
    await tv.hold('Enter');
    await tv.press('ArrowUp');
    const last = String((await tv.count('#menu .line')) - 1);
    assert.equal(await tv.focusedKey(), last);
    await tv.press('ArrowDown');
    assert.equal(await tv.focusedKey(), '0');
  });

  check('a row of apps goes on in the next one; channel keys turn pages', async (tv) => {
    const index = () =>
      tv.page.evaluate(() => [...document.querySelectorAll('#apps .tile')].findIndex((e) => e.matches('.focus')));
    await tv.click('tab:apps');
    await wait(SLIDE_MS);
    await tv.press('ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight');
    assert.equal(await index(), 6);
    await tv.press('PageUp');
    assert.equal(await index(), 0);
    await wait(150);
    await tv.press('PageDown');
    assert.equal(await index(), 18);
    await tv.click('tab:settings');
    await wait(SLIDE_MS);
    await tv.press('PageDown');
    assert.equal(await tv.focusedKey(), 'category:catWall');
  });

  check('there is nothing dead between two tiles or options', async (tv) => {
    const gap = (a, b) =>
      tv.page.evaluate(
        (first, second) => {
          const [left, right] = [first, second].map((s) => document.querySelector(s).getBoundingClientRect());
          const hits = [];
          for (let x = left.right + 1; x < right.left; x += 2)
            hits.push(!!document.elementFromPoint(x, left.top + 40).closest('[data-focus]'));
          return hits.length > 3 && hits.every(Boolean);
        },
        a,
        b,
      );
    assert.ok(await gap('#main .tile:nth-child(3)', '#main .tile:nth-child(4)'), 'tiles');
    await tv.click('tab:settings');
    await tv.click('category:catLook');
    await wait(SLIDE_MS);
    assert.ok(await gap('[data-focus="accent:#34c759"]', '[data-focus="accent:#ffcc00"]'), 'options');
  });

  check('keys that are not for the launcher leave the pointer in charge', async (tv) => {
    const at = (n) =>
      tv.page.evaluate((i) => {
        const { x, y, width } = document.querySelectorAll('#main .tile')[i].getBoundingClientRect();
        return [x + width / 2, y + 60];
      }, n);
    await tv.page.mouse.move(...(await at(1)), { steps: 8 });
    const key = await tv.focusedKey();
    // The TV sends this code when the pointer appears. A short movement must be enough afterwards.
    await tv.page.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { keyCode: 1536 })));
    const [x, y] = await at(1);
    await tv.page.mouse.move(x + 150, y);
    await tv.page.mouse.move(x + 200, y);
    assert.notEqual(await tv.focusedKey(), key);
  });

  check('a press shows at once', async (tv) => {
    await tv.page.keyboard.down('Enter');
    assert.equal(await tv.count('.tile.pressed'), 1);
    await wait(650);
    assert.equal(await tv.count('.pressed'), 0);
    await tv.page.keyboard.up('Enter');
  });
});
