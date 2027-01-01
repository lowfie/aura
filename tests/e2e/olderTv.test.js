/** webOS 22 and 23 have older browsers, Chrome 87 and 94. Here everything they lack in JavaScript is taken away. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openLauncher, wait } from './browser.js';

function makeOlder() {
  delete window.structuredClone;
  delete window.reportError;
  delete Object.hasOwn;
  delete Object.groupBy;
  delete Promise.withResolvers;
  delete AbortSignal.timeout;
  delete Crypto.prototype.randomUUID;
  for (const name of ['roundRect', 'createConicGradient', 'reset']) delete CanvasRenderingContext2D.prototype[name];
  const lists = [Array, String, Object.getPrototypeOf(Uint8Array)];
  for (const name of ['at', 'findLast', 'findLastIndex', 'toSorted', 'toReversed', 'toSpliced', 'with'])
    for (const { prototype } of lists) delete prototype[name];
}

test('works and saves in the browser of an older TV', async () => {
  const tv = await openLauncher({ settings: { holiday: 'newYear' } });
  await tv.page.evaluateOnNewDocument(makeOlder);
  await tv.page.reload();
  await wait(2000);
  assert.equal(await tv.page.evaluate(() => typeof structuredClone + typeof [].at), 'undefinedundefined');
  assert.equal(await tv.focusedKey(), 'youtube_default');

  await tv.click('weather');
  await wait(1200);
  assert.equal(await tv.count('.weather-card.in'), 10);
  await tv.press('Escape');

  await tv.click('tab:settings');
  for (const category of ['catWall', 'catClock', 'catApps', 'catWeather', 'catHolidays', 'catSystem', 'catLook']) {
    await tv.click(`category:${category}`);
    await tv.press('ArrowRight', 'ArrowDown', 'ArrowUp', 'ArrowLeft');
  }
  await tv.click('theme:light');
  await tv.click('tab:main');
  await wait(300);

  // The second copy, without which changes are lost when the TV is switched off.
  const copy = await tv.page.evaluate(
    () =>
      new Promise((resolve) => {
        indexedDB.open('aura').onsuccess = ({ target }) => {
          const request = target.result.transaction('saved').objectStore('saved').get('settings');
          request.onsuccess = () => resolve(request.result);
        };
      }),
  );
  assert.equal(copy.value.theme, 'light');
  assert.deepEqual(tv.errors, []);
  await tv.close();
});
