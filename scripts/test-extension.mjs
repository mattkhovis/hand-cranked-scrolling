import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(process.cwd());
const publicDir = resolve(root, 'public');
const distDir = resolve(root, 'dist');

async function readJson(filePath) {
  return JSON.parse(await readFile(filePath, 'utf8'));
}

async function exists(filePath) {
  await access(filePath);
  return true;
}

const manifest = await readJson(resolve(publicDir, 'manifest.json'));
assert.equal(manifest.manifest_version, 3, 'manifest must use MV3');
assert.ok(manifest.content_scripts?.length, 'manifest must define a content script');
assert.ok(manifest.action?.default_popup, 'manifest must define a popup');

const popupHtml = await readFile(resolve(publicDir, 'popup.html'), 'utf8');
assert.match(popupHtml, /id="enabled"/);
assert.match(popupHtml, /id="size"/);
assert.match(popupHtml, /id="left"/);
assert.match(popupHtml, /id="top"/);

const contentJs = await readFile(resolve(publicDir, 'content.js'), 'utf8');
assert.doesNotMatch(contentJs, /isLocked|lockThreshold/);
assert.match(contentJs, /window\.scrollBy/);
assert.match(contentJs, /window\.scrollTo/);
assert.match(contentJs, /pointerdown/);
assert.match(contentJs, /window\.addEventListener\('wheel'/);
assert.match(contentJs, /window\.addEventListener\('touchmove'/);
assert.match(contentJs, /keydown/);
assert.match(contentJs, /event\.preventDefault\(\)/);
assert.match(contentJs, /top: delta \* SCROLL_PER_DEGREE/);
assert.match(contentJs, /function finishCrank\(/);
assert.match(contentJs, /startSlip\(\)/);

await exists(resolve(distDir, 'manifest.json'));
await exists(resolve(distDir, 'content.js'));
await exists(resolve(distDir, 'popup.html'));
await exists(resolve(distDir, 'popup.js'));
await exists(resolve(distDir, 'popup.css'));

console.log('Extension tests passed.');
