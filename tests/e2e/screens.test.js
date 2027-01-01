import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openLauncher } from './browser.js';

const FORMATS = {
  HD: { width: 1280, height: 720, density: 2 / 3, left: 0 },
  '4K': { width: 1920, height: 1080, deviceScaleFactor: 2, density: 2, left: 0 },
  '21:9': { width: 2560, height: 1080, density: 1, left: 320 },
};

for (const [name, { density, left, ...viewport }] of Object.entries(FORMATS)) {
  test(`fits a ${name} screen: the layout in the middle, the wallpaper everywhere`, async () => {
    const tv = await openLauncher({ viewport, settings: { holiday: 'newYear' } });
    const seen = await tv.page.evaluate(() => {
      const box = (selector) => {
        const { x, y, width, height } = document.querySelector(selector).getBoundingClientRect();
        return [x, y, width, height].map(Math.round);
      };
      const cover = document.querySelector('.tile .holiday-cover');
      return {
        stage: box('#stage')[0],
        photo: box('#wallpaper .photo'),
        shade: box('.shade'),
        photoPixels: document.querySelector('#wallpaper .photo').width,
        coverDensity: cover.width / cover.offsetWidth,
      };
    });
    const whole = [0, 0, viewport.width, viewport.height];
    assert.equal(seen.stage, left);
    assert.deepEqual(seen.photo, whole);
    assert.deepEqual(seen.shade, whole);
    // Never more pixels than the file has, and fewer on a smaller screen.
    assert.equal(seen.photoPixels, Math.round(1920 * Math.min(1, density)));
    assert.ok(Math.abs(seen.coverDensity - Math.min(1.5, density)) < 0.01, `snow at ${seen.coverDensity}`);
    assert.deepEqual(tv.errors, []);
    await tv.close();
  });
}
