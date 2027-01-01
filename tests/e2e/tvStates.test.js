import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openLauncher, wait } from './browser.js';

test('works without Home Chooser: apps, icons, inputs and running apps come through Homebrew Channel', async () => {
  const tv = await openLauncher({ query: '?hcmock=absent' });
  assert.equal(await tv.count('#main .pill'), 0, 'nothing insists on Home Chooser');
  assert.ok((await tv.count('#main .tile')) > 0);
  assert.equal(await tv.count('#main .tile img'), await tv.count('#main .tile'));
  assert.equal(await tv.count('#main [data-focus="youtube_default"].running'), 1);
  await tv.click('youtube_default');
  await wait(1200);
  assert.deepEqual(await tv.launched(), ['youtube']);
  await tv.click('tab:apps');
  assert.equal(await tv.count('#apps .tile'), 19);
  assert.match(await tv.text('#stage'), /Apple TV/);
  assert.deepEqual(tv.errors, []);
  await tv.close();
});

test('the settings say that only the Home button needs Home Chooser', async () => {
  const tv = await openLauncher({ query: '?hcmock=absent' });
  await tv.click('tab:settings');
  await tv.click('category:catSystem');
  assert.match(await tv.text('#settings [data-focus="home"]'), /^Для кнопки Home установите Home Chooser/);
  await tv.close();
});

for (const state of ['before-elevation', 'not-permitted']) {
  test(`shows apps while Home Chooser is not ready: ${state}`, async () => {
    const tv = await openLauncher({ query: `?hcmock=${state}` });
    assert.ok((await tv.count('#main .tile')) > 0);
    assert.equal(await tv.count('#main .pill'), 0);
    await tv.close();
  });
}

test('Home Chooser takes over as soon as it answers', async () => {
  const tv = await openLauncher({ query: '?hcmock=absent' });
  await tv.page.evaluate(() => {
    HomeChooser.mock.scenario = 'selected-home';
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await wait(2500); // it is asked once the launcher is open again and the tiles have arrived
  await tv.page.evaluate(() => {
    HomeChooser.mock.launchPoints = HomeChooser.mock.launchPoints.filter(({ id }) => id !== 'plex');
    HomeChooser.mock.notify('listLaunchPoints');
  });
  await tv.click('tab:apps');
  await wait(300);
  assert.equal(await tv.count('#apps .tile'), 18, 'changes arrive by themselves');
  await tv.close();
});

test('an app that starts or stops gets or loses its dot, and no tile is built again for it', async () => {
  const tv = await openLauncher();
  const report = (running) =>
    tv.page.evaluate((ids) => {
      HomeChooser.mock.running = ids.map((id) => ({ id }));
      HomeChooser.mock.notify('listRunning');
    }, running);
  const running = () =>
    tv.page.evaluate(() => [...document.querySelectorAll('#main .tile.running')].map((tile) => tile.dataset.focus));
  await tv.page.evaluate(() => document.querySelectorAll('#main .tile').forEach((tile) => (tile.isOld = true)));
  await report(['okko']);
  await wait(200);
  assert.deepEqual(await running(), ['okko_default']);
  // Something else changes and has the screen drawn again.
  await tv.page.evaluate(() => {
    HomeChooser.mock.inputs[0].connected = !HomeChooser.mock.inputs[0].connected;
    HomeChooser.mock.notify('listInputs');
  });
  await wait(300);
  assert.deepEqual(await running(), ['okko_default']);
  assert.ok(await tv.page.evaluate(() => [...document.querySelectorAll('#main .tile')].every((tile) => tile.isOld)));
  await tv.close();
});

test('says what is missing when nobody lists the apps, and tries again', async () => {
  const tv = await openLauncher({ query: '?hcmock=absent&hbmock=absent' });
  assert.match(await tv.text('#main .pill'), /Открыть Homebrew Channel/);
  assert.match(await tv.text('#main .dock'), /нужен Homebrew Channel с доступом root/);
  await tv.page.evaluate(() => (HomeChooser.mock.scenario = 'selected-home'));
  await wait(5600);
  assert.equal(await tv.count('#main .pill'), 0);
  assert.ok((await tv.count('#main .tile')) > 0);
  await tv.close();
});

test('asks to become the home screen', async () => {
  const tv = await openLauncher({ query: '?hcmock=not-home' });
  assert.equal(await tv.pressUntil('ArrowUp', 'notice'), 'notice');
  await tv.press('Enter');
  await wait(400);
  assert.deepEqual(await tv.launched(), ['org.webosbrew.homechooser']);
  await tv.close();
});

test('icons that fail at first come later', async () => {
  const tv = await openLauncher();
  await tv.page.evaluate(() => {
    const { getIcons, mock } = HomeChooser;
    const end = performance.now() + 2000;
    HomeChooser.getIcons = (params) =>
      performance.now() < end ? Promise.reject(new Error('timeout')) : getIcons(params);
    const name = (key) => `launchPointId:${key}#extraLargeIcon`;
    mock.batchIcons[name('okko_new')] = mock.batchIcons[name('okko_default')];
    mock.launchPoints = mock.launchPoints.map((point) =>
      point.id === 'okko' ? { ...point, launchPointId: 'okko_new' } : point,
    );
    mock.notify('listLaunchPoints');
  });
  await tv.click('tab:apps');
  const picture = '#apps [data-focus="okko_new"] img';
  await wait(1000);
  assert.equal(await tv.text('#apps [data-focus="okko_new"] .tile-art b'), 'Okko', 'the name until then');
  assert.equal(await tv.count(picture), 0);
  await wait(4500);
  assert.equal(await tv.count(picture), 1);
  await tv.close();
});
