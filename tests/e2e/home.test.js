/** The Home button leads to the main screen from anywhere in Aura. */
import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { openLauncher, wait } from './browser.js';

const SLIDE_MS = 700;
let tv;
before(async () => (tv = await openLauncher()));
after(() => tv.close());

/** webOS gives Home a code of its own, which no keyboard has. */
const pressHome = async () => {
  await tv.page.evaluate(() => {
    for (const type of ['keydown', 'keyup'])
      (document.activeElement ?? document.body).dispatchEvent(
        new KeyboardEvent(type, { keyCode: 1013, bubbles: true, cancelable: true }),
      );
  });
  await wait(SLIDE_MS);
};
const assertAtStart = async () => {
  assert.deepEqual([await tv.screen(), await tv.focusedKey()], ['main', 'youtube_default']);
  assert.equal(await tv.count('#menu.on, .tile.moving, #live.behind'), 0);
};

const PLACES = {
  'the settings': () => tv.click('tab:settings'),
  'deep in a category': async () => {
    await tv.click('tab:settings');
    await tv.press('ArrowDown', 'ArrowDown', 'Enter', 'ArrowDown');
  },
  'the apps': async () => {
    await tv.click('tab:apps');
    await tv.press('ArrowDown', 'ArrowDown');
  },
  'the weather window': () => tv.click('weather'),
  'the running apps': () => tv.press('Escape'),
  'a menu': () => tv.hold('Enter'),
  'moving a tile': async () => {
    await tv.hold('Enter');
    await tv.press('ArrowDown', 'Enter', 'ArrowRight');
    assert.equal(await tv.count('#main .tile.moving'), 1);
    await tv.press('ArrowLeft');
  },
  'another tile': () => tv.press('ArrowRight', 'ArrowRight'),
};
for (const [place, go] of Object.entries(PLACES)) {
  test(`from ${place}`, async () => {
    await go();
    await wait(SLIDE_MS);
    await pressHome();
    await assertAtStart();
  });
}

test('while a city is typed', async () => {
  await tv.click('tab:settings');
  await tv.click('category:catWeather');
  await wait(SLIDE_MS);
  await tv.page.evaluate(() => document.querySelector('#settings input').focus());
  await tv.page.keyboard.type('Каз');
  await pressHome();
  await assertAtStart();
  assert.equal(await tv.page.evaluate(() => document.activeElement.tagName), 'BODY');
  assert.deepEqual(tv.errors, []);
});

/** What Aura has told the TV about the Home key, first and last. */
async function asked(userAgent, query) {
  const launcher = await openLauncher();
  await launcher.page.setUserAgent(userAgent);
  await launcher.page.evaluateOnNewDocument(() => {
    window.asked = [];
    window.PalmSystem = { window: { setProperty: (name, value) => window.asked.push(`${name}=${value}`) } };
  });
  const url = new URL(launcher.page.url());
  url.search = query;
  await launcher.page.goto(url.href);
  await wait(1500);
  const list = await launcher.page.evaluate(() => window.asked);
  await launcher.close();
  return [list[0], list[list.length - 1]].map((entry) => entry.replace('_WEBOS_ACCESS_POLICY_KEYS_HOME=', ''));
}
const browser = (version) =>
  `Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 Chrome/${version}.0.0.0 Safari/537.36`;

test('the TV is asked for the key: at once since webOS 25, before only by the chosen home screen', async () => {
  const [newTv, chosen, notChosen] = await Promise.all([
    asked(browser(120), '?hcmock=not-home'),
    asked(browser(87), ''),
    asked(browser(87), '?hcmock=not-home'),
  ]);
  assert.deepEqual(newTv, ['true', 'true']);
  assert.deepEqual(chosen, ['false', 'true']);
  assert.deepEqual(notChosen, ['false', 'false']);
});

test('after Home the settings are ready at their first category before they are opened', async () => {
  const title = () => tv.text('#settings .pane h2');
  await tv.click('tab:settings');
  const first = await title();
  await tv.click('category:catWeather');
  const second = await title();
  assert.notEqual(second, first);
  await tv.click('tab:main');
  await wait(700);
  assert.equal(await title(), second, 'without Home they stay where they were');
  await pressHome();
  await wait(800);
  assert.equal(await title(), first);
});
