/** Packs dist/ into an .ipk that a TV with Homebrew Channel can install. Needs only the system's tar. */
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const read = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'));
/** The version has one home, package.json; `npm version` changes it there. */
const { version, dependencies } = read('package.json');
const appinfo = { ...read('dist/appinfo.json'), version };
const { id, title } = appinfo;
const work = mkdtempSync(join(tmpdir(), 'aura-ipk-'));

const json = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2));

/** Packs a folder with fixed owners, so that the files belong to root on the TV. */
function tar(folder) {
  const flags = ['--format=gnu', '--owner=0', '--group=0', '--numeric-owner', '--mode=u=rwX,go=rX'];
  return execFileSync('tar', [...flags, '-czf', '-', '-C', folder, '.'], { maxBuffer: 1 << 28 });
}

/** Aura, the fonts and the client of Home Chooser may be passed on only together with their licenses. */
function addLicenses(folder) {
  mkdirSync(folder);
  cpSync(join(root, 'LICENSE'), join(folder, 'aura.txt'));
  for (const name of Object.keys(dependencies))
    cpSync(join(root, 'node_modules', name, 'LICENSE'), join(folder, `${name.split('/')[1]}.txt`));
  for (const name of ['LICENSE-home-chooser', 'NOTICE-home-chooser'])
    cpSync(join(root, 'src/platform/vendor', name), join(folder, `${name}.txt`));
}

/** One member of an `ar` archive: a 60 byte header, then the data padded to an even length. */
function member(name, data) {
  const fields = [name.padEnd(16), '0'.padEnd(12), '0'.padEnd(6), '0'.padEnd(6), '100644'.padEnd(8)];
  const header = `${fields.join('')}${String(data.length).padEnd(10)}\`\n`;
  return Buffer.concat([Buffer.from(header), data, Buffer.from(data.length % 2 ? '\n' : '')]);
}

try {
  const app = join(work, 'data/usr/palm/applications', id);
  const info = join(work, 'data/usr/palm/packages', id);
  const control = join(work, 'control');
  for (const folder of [app, info, control]) mkdirSync(folder, { recursive: true });
  cpSync(join(root, 'dist'), app, { recursive: true });
  json(join(app, 'appinfo.json'), appinfo);
  addLicenses(join(app, 'licenses'));
  json(join(info, 'packageinfo.json'), { id, version, app: id });
  const fields = { Package: id, Version: version, Section: 'misc', Priority: 'optional', Architecture: 'all' };
  const lines = Object.entries({ ...fields, Maintainer: 'N/A', Description: title, 'webOS-Package-Format-Version': 2 });
  writeFileSync(join(control, 'control'), lines.map(([name, value]) => `${name}: ${value}\n`).join(''));

  const file = `${id}_${version}_all.ipk`;
  mkdirSync(join(root, 'release'), { recursive: true });
  writeFileSync(
    join(root, 'release', file),
    Buffer.concat([
      Buffer.from('!<arch>\n'),
      member('debian-binary', Buffer.from('2.0\n')),
      member('control.tar.gz', tar(control)),
      member('data.tar.gz', tar(join(work, 'data'))),
    ]),
  );
  console.log(`release/${file}`);
} finally {
  rmSync(work, { recursive: true });
}
