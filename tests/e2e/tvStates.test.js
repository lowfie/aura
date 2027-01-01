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
