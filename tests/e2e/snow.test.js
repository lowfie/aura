/** Apart from the other holidays because these tests take long: files run side by side. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openLauncher, wait } from './browser.js';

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

for (const way of ['webgl', '2d']) {
  test(`the flakes are drawn and fall: ${way}`, async () => {
    // A small screen and much snow: without a graphics chip a large one is slow, and then the scene gets lighter.
    const settings = { holiday: 'newYear', holidayAmount: 'large', wallpaper: 'black', ambient: false };
    const viewport = { width: 960, height: 540 };
    const tv = await openLauncher({ settings, viewport, hasWebgl: way === 'webgl' });
    const isDrawnWith = (kind) => !!document.querySelector('.holiday-particles').getContext(kind);
    assert.equal(await tv.page.evaluate(isDrawnWith, way), true);
    // They come softly, and on a busy computer late.
    const isSoft = () => getComputedStyle(document.querySelector('.holiday-particles')).opacity !== '1';
    for (let i = 0; i < 40 && (await tv.page.evaluate(isSoft)); i++) await wait(250);
    // Nothing but the black wallpaper is here, so what is bright is a flake.
    const bright = async () => {
      const picture = await tv.page.screenshot({
        clip: { x: 0, y: 225, width: 690, height: 120 },
        encoding: 'base64',
      });
      return tv.page.evaluate(async (data) => {
        const image = new Image();
        image.src = `data:image/png;base64,${data}`;
        await image.decode();
        const canvas = document.createElement('canvas');
        [canvas.width, canvas.height] = [image.width, image.height];
        const context = canvas.getContext('2d');
        context.drawImage(image, 0, 0);
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
        return [...pixels.keys()].filter((i) => i % 4 === 0 && pixels[i] > 150).map((i) => i / 4);
      }, picture);
    };
    const first = await bright();
    await wait(600);
    const second = new Set(await bright());
    // From 20 to 110 by chance; without snow there are none.
    assert.ok(first.length > 10, `${first.length} bright points`);
    assert.ok(first.filter((point) => second.has(point)).length < first.length * 0.3, 'they have moved');
    assert.deepEqual(tv.errors, []);
    await tv.close();
  });
}
