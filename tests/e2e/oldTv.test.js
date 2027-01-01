/**
 * webOS 5 and 6 have Chrome 68 and 79. What they lack and the launcher would use is taken away here:
 * functions in the page, and in the styles the gap of flex boxes, `min()` and `inset`.
 */
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { isDeepStrictEqual } from 'node:util';
import { openLauncher, wait } from './browser.js';

const ASSETS = new URL('../../dist/assets/', import.meta.url);
const built = (ending) =>
  readdirSync(ASSETS)
    .filter((name) => name.endsWith(ending))
    .map((name) => readFileSync(new URL(name, ASSETS), 'utf8'))
    .join('\n');

/** Only grids keep their gap. */
const withoutFlexGap = (css) =>
  css.replace(/\{[^{}]*\}/g, (rule) =>
    rule.includes('display:grid') ? rule : rule.replace(/([{;])gap:[^;}]+/g, '$1'),
  );

function makeOld() {
  delete Array.prototype.flatMap;
  delete Array.prototype.flat;
  delete Array.prototype.at;
  delete String.prototype.replaceAll;
  delete String.prototype.matchAll;
  delete Object.fromEntries;
  delete Object.hasOwn;
  delete Promise.allSettled;
  delete Promise.any;
  delete Animation.prototype.finished;
  delete window.structuredClone;
  delete window.queueMicrotask;
  for (const { prototype } of [Element, Document, DocumentFragment]) delete prototype.replaceChildren;
  delete Element.prototype.toggleAttribute;
  delete CanvasRenderingContext2D.prototype.roundRect;

  const supports = CSS.supports.bind(CSS);
  CSS.supports = (...args) => args[0] !== 'inset' && supports(...args);

  const animate = Element.prototype.animate;
  Element.prototype.animate = function (frames, options) {
    const names = (frame) => Object.keys(frame).filter((name) => !['offset', 'easing'].includes(name));
    const all = new Set(frames.flatMap ? [] : [].concat(...frames.map(names)));
    for (const frame of [frames[0], frames[frames.length - 1]])
      for (const name of all) if (!(name in frame)) throw new DOMException('Partial keyframes', 'NotSupportedError');
    return animate.call(this, frames, options);
  };
}

async function openOld(settings, query) {
  const tv = await openLauncher({ settings, query });
  const css = withoutFlexGap(built('.css'));
  await tv.page.evaluateOnNewDocument(makeOld);
  const session = await tv.page.createCDPSession();
  await session.send('Fetch.enable', { patterns: [{ urlPattern: '*.css' }] });
  session.on('Fetch.requestPaused', ({ requestId }) =>
    session.send('Fetch.fulfillRequest', {
      requestId,
      responseCode: 200,
      responseHeaders: [{ name: 'content-type', value: 'text/css' }],
      body: Buffer.from(css).toString('base64'),
    }),
  );
  await tv.page.reload();
  await wait(2000);
  return tv;
}

/**
 * Where everything lies, in the layout itself: what moves on its own does not matter.
 * The boxes around margins differ; what is in them and after them must not.
 */
const places = (tv, selector) =>
  tv.page.evaluate(
    (root) =>
      Array.from(document.querySelectorAll(`${root} *`))
        .filter((element) => element instanceof HTMLElement && !element.matches('.tiles, .chips, .group'))
        .map(
          (e) =>
            `${e.tagName}.${[...e.classList].sort().join(' ')} ${e.offsetLeft} ${e.offsetTop} ${e.offsetWidth} ${e.offsetHeight}`,
        ),
    selector,
  );

/** On a busy computer one of the two may need longer to get there. */
async function assertSamePlaces(old, fresh, selector, name) {
  const isSame = async () => isDeepStrictEqual(await places(old, selector), await places(fresh, selector));
  for (let i = 0; i < 10 && !(await isSame()); i++) await wait(250);
  assert.deepEqual(await places(old, selector), await places(fresh, selector), name);
}

const LOOKS = [
  { devices: 'cards', weatherStyle: 'full', columns: 6, corners: 'small' },
  { devices: 'list', weatherStyle: 'details', columns: 7, corners: 'large' },
  { devices: 'list', weatherStyle: 'line', columns: 5 },
];
const PANES = ['catLook', 'catWall', 'catClock', 'catHome', 'catApps', 'catWeather', 'catHolidays', 'catSystem'];

LOOKS.forEach((look, i) =>
  test(`everything lies where it does on a new TV, look ${i + 1}`, async () => {
    const settings = { ...look, motion: 'reduced' };
    const [fresh, old] = await Promise.all([openLauncher({ settings }), openOld(settings)]);
    assert.equal(await old.count('.no-flex-gap'), 1);
    assert.equal(await fresh.count('.no-flex-gap'), 0);
    const compare = (selector, name) => assertSamePlaces(old, fresh, selector, name);
    const both = async (key) => {
      await Promise.all([old.click(key), fresh.click(key)]);
      await wait(700);
    };

    await Promise.all([old.press('Escape'), fresh.press('Escape')]);
    assert.ok((await old.count('.running-apps .tile')) > 0);
    await compare('.running-apps', 'running apps');
    await Promise.all([old.press('Escape'), fresh.press('Escape')]);
    await wait(500);
    await compare('#main', 'main');
    await compare('#bar', 'bar');
    await both('weather');
    await compare('#menu', 'weather');
    await Promise.all([old.press('Escape'), fresh.press('Escape')]);
    await both('tab:apps');
    await compare('#apps', 'apps');
    await both('tab:settings');
    for (const pane of i === 0 ? PANES : []) {
      await both(`category:${pane}`);
      await compare('#settings', pane);
    }
    assert.deepEqual(old.errors, []);
    await Promise.all([old.close(), fresh.close()]);
  }),
);

test('notices and menus look the same too', async () => {
  const settings = { motion: 'reduced' };
  const query = '?hcmock=not-home';
  const [fresh, old] = await Promise.all([openLauncher({ settings, query }), openOld(settings, query)]);
  const compare = (selector) => assertSamePlaces(old, fresh, selector, selector);
  await compare('#main');
  await Promise.all([old.hold('Enter'), fresh.hold('Enter')]);
  await wait(700);
  assert.ok((await places(old, '#menu')).length > 3);
  await compare('#menu');
  await Promise.all([old.close(), fresh.close()]);
});

test('starts calm on an old TV, and animations can be switched on', async () => {
  const tv = await openOld({ holiday: 'newYear' });
  assert.equal(await tv.page.evaluate(() => typeof [].flat + typeof [].flatMap), 'undefinedfunction');
  assert.equal(await tv.page.evaluate(() => document.querySelector('#live').dataset.motion), 'calm');
  assert.equal(await tv.focusedKey(), 'youtube_default');

  await tv.click('tab:settings');
  await tv.click('motion:rich');
  await tv.click('tab:main');
  await wait(1500);
  assert.equal(await tv.page.evaluate(() => document.querySelector('#live').dataset.motion), 'rich');
  await tv.click('weather');
  await wait(1200);
  assert.equal(await tv.count('.weather-card.in'), 10);
  await tv.press('Escape');
  await tv.page.evaluate(() => document.querySelector('.holiday-figure')?.click());
  await wait(1500);
  assert.deepEqual(tv.errors, []);
  await tv.close();
});

test('the built files hold nothing that Chrome 68 cannot read', () => {
  const css = built('.css');
  for (const tooNew of [/[;{]inset(-block|-inline)?:/, /[:( ](min|max|clamp)\(/, /conic-gradient/, /\d 0 \d+%,/])
    assert.doesNotMatch(css, tooNew);
  assert.doesNotMatch(built('.js'), /\?\?=|\|\|=|&&=|\?\.\[|\?\.\(|\?\.[a-z]/i);
});
