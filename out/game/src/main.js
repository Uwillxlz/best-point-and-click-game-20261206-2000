// Boot and the one loop: pointer clicks are read every frame, the world advances in fixed
// 1/60 s steps, and the renderer paints what is there. The game moves between three screens:
// title, play and win. Sounds answer each event at once (a click tick, a pickup chime, the
// unlock clunk, the win arpeggio), and the cursor turns into a pointer over anything usable.
//
// ?seed=N fixes the fireflies and sparkles. ?shot=cover|start|puzzle|win (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets window.__shotReady.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import {
  EVENT_DIALOGUE,
  EVENT_HINT,
  EVENT_OIL,
  EVENT_PICKUP,
  EVENT_SELECT,
  EVENT_UNLOCK,
  EVENT_WIN,
  createWorld,
} from './world.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, null);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, renderer.view);
  const audio = createAudio();
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and hints.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Talk to Old Bram — the lamp has gone dark.');
  }

  function endGame() {
    screen = SCREEN_WIN;
    announce(`The light is lit! Gull Rock is safe tonight. Lit in ${Math.floor(world.state.wonAt)} seconds, ${world.state.clicks} clicks.`);
  }

  function playEvent(events) {
    if (events & EVENT_WIN) audio.play('win');
    else if (events & EVENT_PICKUP) audio.play('pickup');
    else if (events & EVENT_UNLOCK) audio.play('unlock');
    else if (events & EVENT_OIL) audio.play('oil');
    else if (events & EVENT_DIALOGUE) audio.play('talk');
    else if (events & EVENT_SELECT) audio.play('click');
    else if (events & EVENT_HINT) audio.play('hint');
  }

  function handleClicks() {
    for (const point of input.takeClicks()) {
      audio.unlock();
      if (screen === SCREEN_TITLE) {
        audio.play('click');
        startGame();
        continue;
      }
      if (screen === SCREEN_WIN) {
        audio.play('click');
        startGame();
        continue;
      }
      const events = world.click(point.x, point.y);
      playEvent(events);
      if (events & EVENT_WIN) endGame();
      else if (world.state.message) announce(world.state.message);
      else if (world.state.dialogue) {
        const line = world.state.dialogue.lines[world.state.dialogue.index];
        announce(`${line.speaker}: ${line.text}`);
      }
    }
  }

  function updateCursor() {
    const hover = input.hover();
    if (!hover.inside || screen !== SCREEN_PLAY) {
      canvas.style.cursor = screen === SCREEN_TITLE || screen === SCREEN_WIN ? 'pointer' : 'default';
      return;
    }
    const over = world.state.dialogue
      || world.hotspotAt(hover.x, hover.y)
      || world.slotAt(hover.x, hover.y);
    canvas.style.cursor = over ? 'pointer' : 'default';
  }

  function hoveredHotspot() {
    const hover = input.hover();
    if (!hover.inside || screen !== SCREEN_PLAY || world.state.dialogue) return null;
    const spot = world.hotspotAt(hover.x, hover.y);
    return spot ? spot.id : null;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleClicks();
    updateCursor();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        const events = world.step(STEP);
        playEvent(events);
        if (events & EVENT_WIN) endGame();
        accumulator -= STEP;
      }
    } else {
      // The win screen keeps the beam sweeping and the sparkles falling.
      while (accumulator >= STEP) {
        world.step(STEP);
        accumulator -= STEP;
      }
    }
    renderer.draw(world.state, screen, hoveredHotspot());
  }

  document.addEventListener('keydown', (event) => {
    if (event.code === 'KeyM') {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
  });

  announce('The Last Light of Gull Rock. Click anywhere to begin.');
  // Debug handle for automated playtests (read-only state, no cheats): the playtest script
  // clicks the real hotspots and reads this to confirm the puzzle advances.
  window.__gullrock = { state: world.state, screen: () => screen };
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
