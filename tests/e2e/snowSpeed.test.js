/** When the snow gives way to a slow TV, and when not. A file of its own because it takes long: files run side by side. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openLauncher, wait } from './browser.js';

/** How many steps lighter the snow has been made. */
const lightnessOf = (tv) => tv.page.evaluate(() => document.querySelector('#holiday-front canvas').dataset.lightness);

test('on a slow TV the snow gives way to the launcher in two steps', async () => {
  const tv = await openLauncher({ settings: { holiday: 'newYear' } });
  await tv.page.evaluateOnNewDocument(() => {
    const request = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (run) => request(() => request(run)); // 30 frames a second
  });
  await tv.page.reload();
  await wait(8000);
  assert.equal(await lightnessOf(tv), '0');
  for (let i = 0; i < 40 && (await lightnessOf(tv)) !== '2'; i++) await wait(500);
  assert.equal(await lightnessOf(tv), '2');

  // Away in an app and back: only after a while is the TV given another chance.
  const leaveAndReturn = async (minutes) => {
    await tv.page.evaluate((skipped) => {
      const now = performance.now.bind(performance);
      performance.now = () => now() + skipped;
      const show = (isHidden) => {
        Object.defineProperty(document, 'hidden', { value: isHidden, configurable: true });
        document.dispatchEvent(new Event('visibilitychange'));
      };
      show(true);
      setTimeout(show, 500, false);
    }, minutes * 60_000);
    await wait(9500); // the snow begins at the latest 8 seconds after the return
  };
  await leaveAndReturn(1);
  assert.equal(await lightnessOf(tv), '2');
  await leaveAndReturn(10);
  assert.equal(await lightnessOf(tv), '0');
  assert.deepEqual(tv.errors, []);
  await tv.close();
});

test('a few short hitches do not take the snow away', async () => {
  const viewport = { width: 960, height: 540 }; // without a graphics chip a large screen is slow
  const tv = await openLauncher({ settings: { holiday: 'newYear', wallpaper: 'black', ambient: false }, viewport });
  await wait(12_000); // the speed is not watched before
  for (let i = 0; i < 4; i++) {
    await tv.page.evaluate(() => {
      const end = performance.now() + 900;
      while (performance.now() < end);
    });
    await wait(1300);
  }
  assert.equal(await lightnessOf(tv), '0');
  await tv.close();
});
