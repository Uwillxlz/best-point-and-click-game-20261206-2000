// Headless playtest for The Last Light of Gull Rock: starts the game, clicks the real
// hotspots the way a player would (Bram, key, oil, door, lamp, lamp), checks the puzzle
// advances to the win screen, and reports console errors and any non-local request.
// Run from the repo root:
//   GAME_DIR=game CHROME=<chrome binary> node tools/playtest.mjs
import http from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import puppeteer from 'puppeteer-core';

const GAME_DIR = process.env.GAME_DIR;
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

const stateOf = () => page.evaluate(() => {
  const g = window.__gullrock;
  const s = g.state;
  return {
    screen: g.screen(), metBram: s.metBram, dialogue: !!s.dialogue,
    hasKey: s.hasKey, hasOil: s.hasOil, doorOpen: s.doorOpen,
    lampOiled: s.lampOiled, lampLit: s.lampLit, won: s.won,
    message: s.message, clicks: s.clicks,
  };
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

await page.goto(`http://127.0.0.1:${port}/index.html`, { waitUntil: 'networkidle0', timeout: 30000 });
await sleep(700);
console.log('loaded:', JSON.stringify(await stateOf()));

// Click to start from the title screen.
await page.mouse.click(640, 600);
await sleep(400);
console.log('after start:', JSON.stringify(await stateOf()));

// Talk to Bram (hotspot centre ~870,490), then click through his three lines.
await page.mouse.click(870, 490);
await sleep(2500);
console.log('after Bram click:', JSON.stringify(await stateOf()));
for (let i = 0; i < 3; i += 1) {
  await page.mouse.click(640, 540);
  await sleep(300);
}
console.log('after dialogue:', JSON.stringify(await stateOf()));

// Take the brass key (signpost ~288,470) and the oil can (crates ~172,570).
await page.mouse.click(288, 470);
await sleep(2000);
console.log('after key:', JSON.stringify(await stateOf()));
await page.mouse.click(172, 570);
await sleep(2000);
console.log('after oil:', JSON.stringify(await stateOf()));

// Unlock the door (644,490), oil the crank (644,120), light the lamp (644,120).
await page.mouse.click(644, 490);
await sleep(2000);
console.log('after door:', JSON.stringify(await stateOf()));
await page.mouse.click(644, 120);
await sleep(2000);
console.log('after oil crank:', JSON.stringify(await stateOf()));
await page.mouse.click(644, 120);
await sleep(1500);
console.log('after lamp:', JSON.stringify(await stateOf()));

const final = await stateOf();
console.log('WIN:', final.won && final.screen === 'win' ? 'YES' : 'NO');
console.log('page errors:', JSON.stringify(errors));
console.log('external requests:', JSON.stringify(external));
await browser.close();
server.close();
process.exit(final.won && errors.length === 0 && external.length === 0 ? 0 : 1);
