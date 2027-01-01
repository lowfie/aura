/**
 * Writes what Homebrew Channel reads to offer Aura and its updates: release/apps.json, the list, and
 * release/description.html, made of docs/homebrew.html.
 * Run it after package.js. GITHUB_REPOSITORY is `owner/name`, as GitHub Actions gives it.
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const repository = process.env.GITHUB_REPOSITORY;
if (!repository) throw new Error('GITHUB_REPOSITORY is not set');

const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const { id, title } = JSON.parse(readFileSync(join(root, 'public/appinfo.json'), 'utf8'));
const ipk = `${id}_${version}_all.ipk`;
const data = readFileSync(join(root, 'release', ipk));
const release = `https://github.com/${repository}/releases/download/v${version}`;
const files = `https://raw.githubusercontent.com/${repository}/v${version}`;
const iconUri = `${files}/public/largeIcon.png`;
const shortDescription = 'Лаунчер в стиле Apple TV / A launcher in the style of Apple TV';

const manifest = {
  id,
  version,
  type: 'web',
  title,
  appDescription: shortDescription,
  iconUri,
  sourceUrl: `https://github.com/${repository}`,
  rootRequired: true,
  ipkUrl: `${release}/${ipk}`,
  ipkHash: { sha256: createHash('sha256').update(data).digest('hex') },
  ipkSize: data.length,
};
const list = {
  paging: { page: 1, count: 1, maxPage: 1, itemsTotal: 1, prevUrl: null, nextUrl: null },
  packages: [
    {
      id,
      title,
      iconUri,
      manifestUrl: `${release}/manifest.json`,
      manifest,
      shortDescription,
      fullDescriptionUrl: 'description.html', // next to the list
    },
  ],
};
const write = (name, value) => writeFileSync(join(root, 'release', name), `${JSON.stringify(value, null, 2)}\n`);
write('manifest.json', manifest);
write('apps.json', list);

// Homebrew Channel puts the text into its own page, so the pictures need complete addresses.
const description = readFileSync(join(root, 'docs/homebrew.html'), 'utf8');
writeFileSync(join(root, 'release/description.html'), description.replaceAll('src="', `src="${files}/docs/`));
