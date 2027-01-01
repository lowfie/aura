/** Renders assets/icon.svg into the PNG files that public/appinfo.json names: `npm run icons`. */
import { readFile } from 'node:fs/promises';
import puppeteer from 'puppeteer-core';

const SIZES = { icon: 80, mediumLargeIcon: 115, largeIcon: 130, extraLargeIcon: 246 };

const svg = await readFile(new URL('icon.svg', import.meta.url), 'utf8');
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH ?? '/usr/bin/google-chrome' });
const page = await browser.newPage();
for (const [name, size] of Object.entries(SIZES)) {
  await page.setViewport({ width: size, height: size });
  await page.setContent(`<style>body { margin: 0 } svg { display: block; width: 100vw }</style>${svg}`);
  await page.screenshot({ path: new URL(`../public/${name}.png`, import.meta.url).pathname });
}
await browser.close();
