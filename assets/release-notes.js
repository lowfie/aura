/**
 * Prints what CHANGELOG.md says about a version, for the description of its release on GitHub:
 * node assets/release-notes.js 0.4.0
 * Fails when nothing is written there, so that no release goes out without a description.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const version = process.argv[2]?.replace(/^v/, '');
const repository = process.env.GITHUB_REPOSITORY;

/** "0.4.0 (2027-01-01)" and the text below it, newest first. */
const sections = readFileSync(join(root, 'CHANGELOG.md'), 'utf8').split(/^## /m).slice(1);
const index = sections.findIndex((section) => section.split(/\s/, 1)[0] === version);
const text = sections[index]?.slice(sections[index].indexOf('\n')).trim();
if (!text) throw new Error(`CHANGELOG.md says nothing about ${version}`);

const previous = sections[index + 1]?.split(/\s/, 1)[0];
const link = `https://github.com/${repository}/compare/v${previous}...v${version}`;
console.log(repository && previous ? `${text}\n\n**Все изменения в коде:** ${link}` : text);
