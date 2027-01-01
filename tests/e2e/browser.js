/** Opens the built launcher in Chrome the way the TV does, from file://, with demo apps and a fixed forecast. */
import { after } from 'node:test';
import puppeteer from 'puppeteer-core';

const PAGE = new URL('../../dist/index.html', import.meta.url).href;
const START_MS = 1500;

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** A failed test leaves its browser open, and the run would wait for it for ever. */
const browsers = [];
after(() => Promise.all(browsers.map((browser) => browser.close())));

/**
 * @param {object} [options]
 * @param {string} [options.query] Demo state, for example `?hcmock=absent`.
 * @param {object} [options.settings] Saved settings to start with. Holidays are off unless given.
 * @param {object} [options.viewport] Size and `deviceScaleFactor` of the screen; Full HD unless given.
 * @param {boolean} [options.hasWebgl] Without a graphics chip Chrome offers WebGL only when told to.
 * @param {string} [options.date] Pretends that the launcher starts on this day.
 */
export async function openLauncher({ query = '', settings = {}, date, viewport, hasWebgl = false } = {}) {
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome',
    defaultViewport: { width: 1920, height: 1080, ...viewport },
    args: hasWebgl ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--disable-3d-apis'],
  });
  browsers.push(browser);
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await mockWeather(page);
  await page.evaluateOnNewDocument(prepare, { holiday: 'off', ...settings }, date);
  await page.goto(PAGE + query);
  await wait(START_MS);

  const focusedKey = () => page.evaluate(() => document.querySelector('.focus')?.dataset.focus);
  async function press(...keys) {
    for (const key of keys) {
      await page.keyboard.press(key);
      await wait(60);
    }
  }
  return {
    page,
    errors,
    press,
    focusedKey,
    async hold(key, ms = 650) {
      await page.keyboard.down(key);
      await wait(ms);
      await page.keyboard.up(key);
    },
    /** Waits for what comes by itself after the start, however busy the computer is. */
    until: (isThere) => page.waitForFunction(isThere, { polling: 50, timeout: 8000 }),
    /** Presses a key until the highlighted element has a key with this beginning. */
    async pressUntil(key, prefix, limit = 14) {
      for (let i = 0; i < limit && !(await focusedKey())?.startsWith(prefix); i++) await press(key);
      return focusedKey();
    },
    /** Also takes `setting:value`, and then leafs through the line of this setting until it shows the value. */
    click: (key) =>
      page.evaluate((k) => {
        const find = (name) => document.querySelector(`#stage [data-focus="${name}"]`);
        const button = find(k);
        if (button) return button.click();
        const [name, value] = k.split(':');
        for (let i = 0; i < 20 && find(name).dataset.value !== value; i++) find(name).click();
        if (find(name).dataset.value !== value) throw new Error(`no ${k}`);
      }, key),
    screen: () => page.evaluate(() => document.querySelector('#live').dataset.screen),
    saved: (name) => page.evaluate((key) => JSON.parse(localStorage.getItem(`aura.${key}`) ?? '{}'), name),
    launched: () => page.evaluate(() => HomeChooser.mock.launches.map(({ id }) => id)),
    text: (selector) => page.evaluate((s) => document.querySelector(s)?.textContent, selector),
    count: (selector) => page.evaluate((s) => document.querySelectorAll(s).length, selector),
    close: () => browser.close(),
  };
}

/** Runs in the page before its own code. */
function prepare(settings, date) {
  if (!localStorage.getItem('aura.settings')) localStorage.setItem('aura.settings', JSON.stringify(settings));
  if (!date) return;
  const RealDate = Date;
  const shift = new RealDate(date).getTime() - RealDate.now();
  window.Date = class extends RealDate {
    constructor(...args) {
      super(...(args.length ? args : [RealDate.now() + shift]));
    }
  };
}

async function mockWeather(page) {
  await page.setRequestInterception(true);
  page.on('request', (request) => {
    const { hostname, searchParams } = new URL(request.url().startsWith('http') ? request.url() : 'file://local/');
    if (!hostname.endsWith('open-meteo.com')) return void request.continue();
    const body = JSON.stringify(hostname.startsWith('geocoding') ? citiesFor(searchParams.get('name')) : FORECAST);
    return void request.respond({
      headers: { 'access-control-allow-origin': '*' },
      contentType: 'application/json',
      body,
    });
  });
}

/** What the service really answers: it knows Murmansk, but not its Russian name. */
const MURMANSK = { admin1: 'Мурманская Область', country: 'Россия', latitude: 68.98, longitude: 33.09 };
const CITIES = {
  тверь: [
    {
      id: 1,
      feature_code: 'PPL',
      name: 'Тверь',
      admin1: 'Тверская область',
      country: 'Россия',
      latitude: 56.86,
      longitude: 35.9,
    },
  ],
  мурманск: [
    { id: 2, feature_code: 'PPL', name: 'Мурманские Ворота', country: 'Россия', latitude: 60.69, longitude: 32.1 },
  ],
  murmansk: [{ id: 3, feature_code: 'PPLA', name: 'Murmansk', population: 295_374, ...MURMANSK }],
};
const citiesFor = (name) => ({ results: CITIES[name] });
const range = (count, make) => Array.from({ length: count }, (_, i) => make(i));
const FORECAST = {
  utc_offset_seconds: 10_800,
  current: {
    temperature_2m: -3.4,
    apparent_temperature: -8,
    weather_code: 71,
    is_day: 1,
    relative_humidity_2m: 80,
    wind_speed_10m: 4,
    wind_gusts_10m: 9,
    wind_direction_10m: 225,
    dew_point_2m: -6,
    pressure_msl: 1012,
    visibility: 8200,
    uv_index: 1,
  },
  hourly: {
    time: range(14, (i) => `2026-01-01T${String(i + 8).padStart(2, '0')}:00`),
    temperature_2m: range(14, (i) => i - 5),
    weather_code: range(14, (i) => [3, 2, 71][i % 3]),
    is_day: range(14, (i) => Number(i < 9)),
    precipitation_probability: range(14, (i) => i * 7),
  },
  daily: {
    time: range(10, (i) => `2026-01-${String(i + 1).padStart(2, '0')}`),
    weather_code: [71, 3, 0, 61, 2, 95, 45, 80, 73, 1],
    temperature_2m_max: [1, 2, 3, 4, 5, 8, 6, 2, -1, -4],
    temperature_2m_min: [-5, -4, -3, -2, -1, 2, 1, -3, -7, -12],
    sunrise: range(10, () => '2026-01-01T08:57'),
    sunset: range(10, () => '2026-01-01T16:08'),
    precipitation_sum: [2.4, 0.3, 0, 7, 0, 12, 0, 3, 1, 0],
    precipitation_probability_max: [90, 30, 0, 75, 5, 95, 10, 60, 40, 0],
  },
};
