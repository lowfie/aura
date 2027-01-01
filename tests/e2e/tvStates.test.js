import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openLauncher, wait } from './browser.js';

test('says when Home Chooser is missing', async () => {
  const tv = await openLauncher({ query: '?hcmock=absent' });
  assert.match(await tv.text('#main .pill'), /^Home Chooser не отвечает/);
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
  assert.equal(await tv.count('#apps [data-focus="okko_new"] .tile-art b'), 1);
  assert.equal(await tv.count(picture), 0);
  await wait(4500);
  assert.equal(await tv.count(picture), 1);
  await tv.close();
});
