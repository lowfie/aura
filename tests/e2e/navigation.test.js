import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { openLauncher, wait } from './browser.js';

let tv;
before(async () => {
  tv = await openLauncher();
});
after(() => tv.close());

test('starts on the first favorite', async () => {
  assert.equal(await tv.focusedKey(), 'youtube_default');
});

test('OK on the devices widget switches to the input', async () => {
  await tv.press('ArrowUp');
  assert.match(await tv.focusedKey(), /^input:/);
  await tv.press('Enter');
  await wait(400);
  assert.match((await tv.launched())[0], /^com\.webos\.app\.hdmi/);
  await wait(1200);
});

test('tabs switch while the highlight passes over them', async () => {
  await tv.pressUntil('ArrowUp', 'bar:');
  await tv.pressUntil('ArrowLeft', 'tab:main');
  assert.deepEqual([await tv.screen(), await tv.focusedKey()], ['main', 'tab:main']);
  await tv.press('ArrowRight');
  assert.deepEqual([await tv.screen(), await tv.focusedKey()], ['apps', 'tab:apps']);
});

test('an app moves with the arrows', async () => {
  await tv.press('ArrowDown', 'ArrowRight');
  assert.equal(await tv.focusedKey(), 'kinopoisk_default');
  await tv.hold('Enter');
  await tv.press('ArrowDown', 'Enter', 'ArrowRight', 'Enter');
  const { order } = await tv.saved('layout');
  assert.deepEqual(order.slice(0, 3), ['youtube_default', 'okko_default', 'kinopoisk_default']);
  assert.equal(await tv.count('.tile.moving'), 0);
});

test('Back returns to the main screen; the edges lead to the next one', async () => {
  await tv.click('tab:apps');
  await tv.press('Escape');
  assert.equal(await tv.screen(), 'main');
  assert.match(await tv.focusedKey(), /^input:/, 'where the highlight was before');
  for (let i = 0; i < 5 && (await tv.screen()) === 'main'; i++) await tv.press('ArrowDown');
  assert.equal(await tv.screen(), 'apps');
  await tv.press('ArrowLeft', 'ArrowLeft', 'ArrowLeft', 'ArrowLeft', 'ArrowLeft');
  assert.equal(await tv.screen(), 'main');
});

test('Back leads to the screen before, to the place that was highlighted there', async () => {
  const other = await openLauncher();
  const where = async () => [await other.screen(), await other.focusedKey()];
  const openSettings = async () => {
    await other.click('tab:settings');
    assert.equal(await other.screen(), 'settings');
  };
  await other.press('ArrowRight');
  const onMain = await where();
  await openSettings();
  await other.press('Escape');
  assert.deepEqual(await where(), onMain);

  await other.click('tab:apps');
  await other.press('ArrowDown', 'ArrowRight');
  const onApps = await where();
  assert.equal(onApps[0], 'apps');
  await openSettings();
  await other.press('ArrowRight', 'Escape');
  assert.equal(await other.screen(), 'settings', 'from a control first to its category');
  await other.press('Escape');
  assert.deepEqual(await where(), onApps);
  await other.press('Escape');
  assert.deepEqual(await where(), onMain);

  // Home forgets the way.
  await other.click('tab:apps');
  await openSettings();
  await other.page.evaluate(() => document.dispatchEvent(new Event('webOSRelaunch')));
  await wait(500);
  await openSettings();
  await other.press('Escape');
  assert.equal(await other.screen(), 'main');
  assert.deepEqual(other.errors, []);
  await other.close();
});

test('the top bar has inputs, network, TV settings and settings', async () => {
  await tv.pressUntil('ArrowUp', 'bar:');
  await tv.pressUntil('ArrowLeft', 'tab:main');
  const seen = [];
  for (let i = 0; i < 5; i++) {
    await tv.press('ArrowRight');
    seen.push(await tv.focusedKey());
  }
  assert.deepEqual(seen, ['tab:apps', 'bar:inputs', 'bar:network', 'bar:tv-settings', 'tab:settings']);
});

test('TV settings open', async () => {
  await tv.press('ArrowLeft', 'Enter');
  await wait(400);
  assert.equal((await tv.launched()).at(-1), 'com.palm.app.settings');
  await wait(1300);
});

test('menus of the network and the inputs give the highlight back', async () => {
  await tv.press('ArrowLeft', 'Enter');
  const menu = await tv.text('#menu .card');
  for (const text of ['Wi-Fi · Demo Wi-Fi', 'Интернет работает', 'IP 192.168.1.10']) assert.ok(menu.includes(text));
  await tv.press('Escape');
  assert.equal(await tv.focusedKey(), 'bar:network');
  await tv.press('ArrowLeft', 'Enter');
  assert.equal(await tv.count('#menu .line'), 4);
  await tv.press('Escape', 'Escape');
  assert.equal(await tv.screen(), 'main');
});

test('no errors in the page', () => assert.deepEqual(tv.errors, []));
