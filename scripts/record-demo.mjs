import puppeteer from 'puppeteer';
import GIFEncoder from 'gif-encoder-2';
import { PNG } from 'pngjs';
import { createWriteStream } from 'node:fs';
import { writeFile, mkdir } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const distDir = resolve(root, 'dist');
const assetsDir = resolve(root, 'assets');

await mkdir(assetsDir, { recursive: true });

const W = 900;
const H = 560;
const FPS = 10;
const DELAY = Math.round(1000 / FPS);

// A long local page so we don't depend on network and get clean GIF colours
const DEMO_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>The Analytical Engine — A Brief History</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: Georgia, serif;
    font-size: 17px;
    line-height: 1.75;
    color: #1a1208;
    background: #f9f4ec;
    max-width: 780px;
    margin: 0 auto;
    padding: 52px 40px 120px;
  }
  h1 { font-size: 2.1rem; margin-bottom: 12px; font-weight: normal; }
  h2 { font-size: 1.3rem; margin: 36px 0 12px; font-weight: normal; border-bottom: 1px solid #c8b89a; padding-bottom: 6px; }
  p { margin-bottom: 18px; }
  .byline { color: #7a6040; font-size: 0.88rem; margin-bottom: 32px; }
  blockquote {
    border-left: 3px solid #c8a85a;
    padding: 10px 20px;
    margin: 24px 0;
    color: #4a3820;
    font-style: italic;
    background: rgba(200, 168, 90, 0.08);
    border-radius: 0 6px 6px 0;
  }
</style>
</head>
<body>
  <h1>The Analytical Engine</h1>
  <p class="byline">A Brief History of Mechanical Computing · Vol. IV</p>

  <p>Charles Babbage conceived of the Analytical Engine in 1837, imagining a general-purpose mechanical computer centuries before the transistor existed. Driven entirely by steam and precision-crafted brass gears, the machine would have been capable of any calculation expressible in the language of mathematics.</p>

  <p>The Engine was never completed in Babbage's lifetime. Its scope was staggering — over 25,000 individual parts, requiring tolerances that pushed Victorian manufacturing to its absolute limit. Each component had to be hand-filed, hand-fitted, hand-tested. A single miscalculation in a gear tooth could propagate errors across the entire mechanism.</p>

  <blockquote>"The Analytical Engine has no pretensions whatever to originate anything. It can only do what we know how to order it to perform." — Ada Lovelace, 1843</blockquote>

  <h2>The Mill and the Store</h2>

  <p>Babbage divided the Engine into two fundamental units: the Mill (which we would today call the CPU) and the Store (the memory). Numbers would be held in the Store — a forest of vertical columns, each capable of holding a fifty-digit decimal number — and brought to the Mill for arithmetic operations.</p>

  <p>The Mill itself was a marvel of interlocking mechanisms. Addition was accomplished by the familiar carry operation, executed mechanically by a cascade of levers that propagated the carry digit through adjacent columns. Subtraction used the complement method. Multiplication and division were achieved through repeated addition and subtraction, automatically directed by the machine's control mechanism.</p>

  <p>What made the Engine truly revolutionary was its ability to be programmed. Punch cards, adapted from Jacquard loom technology, would supply both the sequence of operations and the data. The machine could execute conditional branches — choosing one sequence of operations or another depending on the result of a previous calculation — a feat that would not be surpassed in elegance until the stored-program computers of the 1940s.</p>

  <h2>The Role of Ada Lovelace</h2>

  <p>Augusta Ada King, Countess of Lovelace, translated an Italian memoir of the Engine written by Luigi Menabrea. Her translation included notes so extensive they tripled the length of the original text. Among those notes was what many historians consider the first algorithm intended to be processed by a machine: a method for computing Bernoulli numbers.</p>

  <p>Lovelace grasped something that Babbage himself seemed reluctant to articulate — that the Engine was not merely a calculator but a symbol-manipulator. Given the right encoding, it could operate on music, on language, on any domain that could be represented as rules and relationships.</p>

  <h2>Difference vs. Analytical</h2>

  <p>Babbage had earlier designed the Difference Engine, a simpler machine for tabulating polynomial functions. The Difference Engine could only evaluate fixed formulas; it had no branching, no loop, no concept of a program. The Analytical Engine superseded it in conception, though neither was ever completed to full specification.</p>

  <p>In the 1990s, the Science Museum in London built a working Difference Engine No. 2 from Babbage's original drawings, using only materials and techniques available in the Victorian era. It works perfectly. The gears mesh, the columns turn, the output lever prints results onto a soft metal plate. Babbage was right. The metal was never the problem.</p>

  <blockquote>"If it is possible to make a machine which will execute one order, is it not possible to make one which will execute two? And if two, why not two thousand?" — Charles Babbage</blockquote>

  <h2>Legacy</h2>

  <p>The Analytical Engine's legacy is impossible to overstate. John von Neumann's architecture for electronic computers echoes Babbage's Mill-and-Store distinction almost exactly. The concept of stored programs, of conditional execution, of separating data from instructions — all of it was articulated, in mechanical terms, more than a century before the first electronic computer switched on.</p>

  <p>We build in silicon what Babbage imagined in brass. The cranks are gone. The steam is gone. But the logic remains unchanged.</p>
</body>
</html>`;

const DEMO_PAGE_PATH = resolve(assetsDir, '_demo_page.html');
await writeFile(DEMO_PAGE_PATH, DEMO_HTML, 'utf8');

console.log('Launching browser…');

const browser = await puppeteer.launch({
  headless: true,
  args: [
    `--disable-extensions-except=${distDir}`,
    `--load-extension=${distDir}`,
    '--no-sandbox',
    '--disable-setuid-sandbox',
    `--window-size=${W},${H}`,
  ],
});

const pages = await browser.pages();
const page = pages[0] ?? (await browser.newPage());
await page.setViewport({ width: W, height: H });

await page.goto(`file://${DEMO_PAGE_PATH}`, { waitUntil: 'domcontentloaded' });

// Wait for content script to inject and panel to appear
await new Promise(r => setTimeout(r, 1500));

// Scroll down so slipping has room to bring us back
await page.evaluate(() => window.scrollTo({ top: 520, behavior: 'instant' }));
await new Promise(r => setTimeout(r, 300));

// Inject a fake cursor element for visual clarity
await page.evaluate(() => {
  const el = document.createElement('div');
  el.id = '__cursor';
  el.style.cssText = [
    'position:fixed', 'width:18px', 'height:18px', 'border-radius:50%',
    'background:rgba(255,255,255,0.92)', 'border:2px solid rgba(0,0,0,0.45)',
    'pointer-events:none', 'z-index:2147483646',
    'transform:translate(-50%,-50%)',
    'box-shadow:0 2px 10px rgba(0,0,0,0.35)',
    'transition:none',
  ].join(';');
  document.documentElement.appendChild(el);
});

async function setCursor(x, y) {
  await page.evaluate((x, y) => {
    const el = document.getElementById('__cursor');
    if (el) { el.style.left = x + 'px'; el.style.top = y + 'px'; }
  }, x, y);
}

// Find crank centre in page coords
const crank = await page.evaluate(() => {
  const host = document.querySelector('#hand-cranked-scrolling-host');
  if (!host?.shadowRoot) return null;
  const btn = host.shadowRoot.querySelector('.crank');
  if (!btn) return null;
  const r = btn.getBoundingClientRect();
  return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, radius: r.width * 0.36 };
});

if (!crank) {
  console.error('Crank not found — is the extension loaded?');
  await browser.close();
  process.exit(1);
}

const { cx, cy, radius } = crank;

// ── Recording helpers ──────────────────────────────────────────────────────

const frames = [];

async function snap() {
  frames.push(Buffer.from(await page.screenshot({ type: 'png' })));
}

async function wait(ms) {
  return new Promise(r => setTimeout(r, ms));
}

// Move cursor smoothly from (x0,y0) to (x1,y1) over `steps` frames
async function glide(x0, y0, x1, y1, steps) {
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = x0 + (x1 - x0) * t;
    const y = y0 + (y1 - y0) * t;
    await setCursor(x, y);
    await snap();
    await wait(DELAY);
  }
}

// ── Phase 0: pause on page (5 frames) ─────────────────────────────────────

await setCursor(-40, -40); // cursor off-screen
for (let i = 0; i < 5; i++) { await snap(); await wait(DELAY); }

// ── Phase 1: cursor glides toward crank (8 frames) ────────────────────────

const approachX = cx + radius * 0.8;
const approachY = cy - radius * 0.8;
await glide(cx + 180, cy - 140, approachX, approachY, 8);

// ── Phase 2: pointer down + crank clockwise (24 frames, ~2.5 rotations) ───

const startAngle = -Math.PI / 2; // top
const startPx = cx + radius * Math.cos(startAngle);
const startPy = cy + radius * Math.sin(startAngle);

await setCursor(startPx, startPy);
await page.mouse.move(startPx, startPy);
await page.mouse.down();
await snap();
await wait(DELAY);

const CRANK_FRAMES = 28;
const TOTAL_ROTATION = 2.5 * 2 * Math.PI;

for (let i = 1; i <= CRANK_FRAMES; i++) {
  const angle = startAngle + (i / CRANK_FRAMES) * TOTAL_ROTATION;
  const x = cx + radius * Math.cos(angle);
  const y = cy + radius * Math.sin(angle);
  await setCursor(x, y);
  await page.mouse.move(x, y);
  await snap();
  await wait(DELAY);
}

// ── Phase 3: release + cursor retreats (4 frames) ─────────────────────────

await page.mouse.up();
const releaseAngle = startAngle + TOTAL_ROTATION;
const relX = cx + radius * Math.cos(releaseAngle);
const relY = cy + radius * Math.sin(releaseAngle);
await glide(relX, relY, relX + 100, relY - 80, 4);

// ── Phase 4: watch slip (18 frames) ───────────────────────────────────────

await setCursor(-40, -40);
for (let i = 0; i < 18; i++) { await snap(); await wait(DELAY); }

await browser.close();

// ── Encode GIF ─────────────────────────────────────────────────────────────

console.log(`Encoding ${frames.length} frames at ${W}×${H}…`);

const outputPath = resolve(assetsDir, 'demo.gif');
const encoder = new GIFEncoder(W, H, 'neuquant', true, frames.length);
const stream = createWriteStream(outputPath);

encoder.createReadStream().pipe(stream);
encoder.start();
encoder.setRepeat(0);
encoder.setDelay(DELAY);
encoder.setQuality(12);

for (const buf of frames) {
  const png = PNG.sync.read(buf);
  encoder.addFrame(png.data);
}

encoder.finish();

await new Promise((res, rej) => {
  stream.on('finish', res);
  stream.on('error', rej);
});

// Clean up temp page
import { unlink } from 'node:fs/promises';
await unlink(DEMO_PAGE_PATH).catch(() => {});

const sizeKb = Math.round((await import('node:fs')).statSync(outputPath).size / 1024);
console.log(`Done → assets/demo.gif (${sizeKb} KB, ${frames.length} frames)`);
