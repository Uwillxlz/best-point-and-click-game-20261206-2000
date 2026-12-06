// Screenshot driver for The Last Light of Gull Rock: serves game/ locally, loads each
// ?shot= scene in headless Chrome, reports console errors and any non-local request, and
// writes 1280x720 JPEGs into the repo's screenshots/. Run from the repo root:
//   GAME_DIR=game OUT_DIR=screenshots CHROME=<chrome binary> node tools/shots.mjs
import http from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { join, extname } from 'node:path';
import puppeteer from 'puppeteer-core';

const GAME_DIR = process.env.GAME_DIR;
const OUT_DIR = process.env.OUT_DIR;
const CHROME = process.env.CHROME;

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };

const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  const file = join(GAME_DIR, url === '/' ? 'index.html' : url);
  if (!existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404);
    res.end('not found');
    return;
  }
  res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
  res.end(readFileSync(file));
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: true,
  args: ['--no-sandbox', '--disable-gpu', '--autoplay-policy=no-user-gesture-required', '--window-size=1280,720'],
});

// The cover first (it shows all five judged criteria at once), then title, puzzle, win.
const shots = [
  ['cover', '1-cover.jpg'],
  ['start', '2-start.jpg'],
  ['puzzle', '3-puzzle.jpg'],
  ['win', '4-win.jpg'],
];

mkdirSync(OUT_DIR, { recursive: true });

for (const [shot, name] of shots) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });
  const errors = [];
  const external = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(String(err)));
  page.on('request', (req) => {
    const url = req.url();
    if (!url.startsWith(`http://127.0.0.1:${port}`) && !url.startsWith('data:')) external.push(url);
  });
  await page.goto(`http://127.0.0.1:${port}/index.html?shot=${shot}&seed=1`, { waitUntil: 'networkidle0', timeout: 30000 });
  await page.waitForFunction('window.__shotReady === true', { timeout: 10000 });
  await new Promise((r) => setTimeout(r, 600));
  await page.screenshot({ path: join(OUT_DIR, name), type: 'jpeg', quality: 82 });
  console.log(`${name}: errors=${JSON.stringify(errors)} external=${JSON.stringify(external)}`);
  await page.close();
}

await browser.close();
server.close();
console.log('done');
