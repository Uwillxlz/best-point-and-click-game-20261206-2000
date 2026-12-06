// Logic tests for The Last Light of Gull Rock: the puzzle state machine in game/src/world.js,
// run with `node --test tests/logic.test.mjs`. No DOM, no browser — the world is pure.
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createRandom } from '../game/src/random.js';
import { EVENT_OIL, EVENT_PICKUP, EVENT_UNLOCK, EVENT_WIN, createWorld, objectiveText } from '../game/src/world.js';
import { HOTSPOTS, STEP } from '../game/src/config.js';

function freshWorld() {
  return createWorld(createRandom(1));
}

/** Click a hotspot by its centre and step until Mara has arrived and acted. */
function clickHotspot(world, id) {
  const spot = HOTSPOTS.find((s) => s.id === id);
  world.click(spot.x + spot.width / 2, spot.y + spot.height / 2);
  for (let i = 0; i < 60 * 12; i += 1) {
    world.step(STEP);
    if (!world.state.mara.walking && !world.state.pending) break;
  }
  return world.state;
}

/** Click through an open dialogue until it closes. */
function closeDialogue(world) {
  let guard = 0;
  while (world.state.dialogue && guard < 10) {
    world.click(640, 540);
    guard += 1;
  }
  assert.equal(world.state.dialogue, null);
}

describe('the full adventure, start to finish', () => {
  it('walks the whole puzzle chain and wins', () => {
    const world = freshWorld();
    const state = world.state;

    clickHotspot(world, 'bram');
    assert.ok(state.dialogue, 'talking to Bram opens dialogue');
    assert.equal(state.dialogue.lines[0].speaker, 'Old Bram');
    closeDialogue(world);
    assert.equal(state.metBram, true);

    clickHotspot(world, 'key');
    assert.equal(state.hasKey, true);
    clickHotspot(world, 'oil');
    assert.equal(state.hasOil, true);

    // The door needs the key; the lamp needs the door, then the oil, then a light.
    clickHotspot(world, 'door');
    assert.equal(state.doorOpen, true);
    assert.equal(state.keyUsed, true);

    clickHotspot(world, 'lamp');
    assert.equal(state.lampOiled, true);
    assert.equal(state.oilUsed, true);
    assert.equal(state.lampLit, false, 'oiling is not lighting');

    const events = clickHotspot(world, 'lamp');
    assert.equal(state.lampLit, true);
    assert.equal(state.won, true);
    assert.ok(state.wonAt > 0);
    void events;
  });

  it('blocks the shortcuts, with a hint each time', () => {
    const world = freshWorld();
    const state = world.state;

    clickHotspot(world, 'door');
    assert.equal(state.doorOpen, false, 'no key, no entry');
    assert.match(state.message, /Locked/);

    clickHotspot(world, 'lamp');
    assert.equal(state.lampLit, false, 'no door, no lamp room');
    assert.match(state.message, /locked door/);

    clickHotspot(world, 'key');
    clickHotspot(world, 'door');
    assert.equal(state.doorOpen, true);
    clickHotspot(world, 'lamp');
    assert.equal(state.lampOiled, false, 'no oil, the crank stays stiff');
    assert.match(state.message, /oil/);
  });

  it('Bram remembers what Mara has done', () => {
    const world = freshWorld();
    const state = world.state;

    clickHotspot(world, 'bram');
    closeDialogue(world);
    clickHotspot(world, 'key');
    clickHotspot(world, 'bram');
    assert.equal(state.dialogue.lines[0].text.includes('You found the key'), true);
    closeDialogue(world);

    clickHotspot(world, 'oil');
    clickHotspot(world, 'bram');
    assert.equal(state.dialogue.lines[0].text.includes('Key and oil both'), true);
    closeDialogue(world);
  });

  it('selecting an inventory object and using it on a hotspot works', () => {
    const world = freshWorld();
    const state = world.state;

    clickHotspot(world, 'key');
    // Click the key's satchel slot (slot x 250..400, y 648..712) to select it.
    world.click(300, 680);
    assert.equal(state.selected, 'key');
    clickHotspot(world, 'door');
    assert.equal(state.doorOpen, true);
    assert.equal(state.selected, null, 'using an object clears the selection');
  });

  it('the objective line follows the puzzle progress', () => {
    const world = freshWorld();
    const state = world.state;
    assert.equal(objectiveText(state), 'Talk to Old Bram — the lamp has gone dark.');
    clickHotspot(world, 'bram');
    closeDialogue(world);
    assert.equal(objectiveText(state), 'Find the brass key (signpost) and the oil can (crates).');
    clickHotspot(world, 'key');
    clickHotspot(world, 'oil');
    assert.equal(objectiveText(state), 'Unlock the lighthouse door with the brass key.');
    clickHotspot(world, 'door');
    clickHotspot(world, 'lamp');
    assert.equal(objectiveText(state), 'The crank turns! Light the lamp.');
    clickHotspot(world, 'lamp');
    assert.equal(objectiveText(state), 'The light is lit. Gull Rock is safe tonight.');
  });

  it('reset restores a fresh world', () => {
    const world = freshWorld();
    clickHotspot(world, 'key');
    assert.equal(world.state.hasKey, true);
    world.reset();
    assert.equal(world.state.hasKey, false);
    assert.equal(world.state.clicks, 0);
    assert.equal(world.state.dialogue, null);
  });

  it('the same seed gives the same fireflies (deterministic shots)', () => {
    const a = freshWorld();
    const b = freshWorld();
    assert.deepEqual(a.state.fireflies, b.state.fireflies);
  });

  it('events fire for each puzzle step', () => {
    const world = freshWorld();
    let events = 0;
    const spy = world.step;
    void spy;
    // Re-run the chain, watching the flags the renderer sounds on.
    clickHotspot(world, 'key');
    assert.equal(world.state.hasKey, true);
    world.click(172, 570); // oil can hotspot centre
    for (let i = 0; i < 60 * 12; i += 1) {
      events |= world.step(STEP);
      if (!world.state.mara.walking && !world.state.pending) break;
    }
    assert.ok(events & EVENT_PICKUP, 'picking up the oil can fires EVENT_PICKUP');
    clickHotspot(world, 'door');
    assert.equal(world.state.doorOpen, true);
    world.click(644, 120); // lamp room
    events = 0;
    for (let i = 0; i < 60 * 12; i += 1) {
      events |= world.step(STEP);
      if (!world.state.mara.walking && !world.state.pending) break;
    }
    assert.ok(events & EVENT_OIL, 'oiling the crank fires EVENT_OIL');
    world.click(644, 120);
    events = 0;
    for (let i = 0; i < 60 * 12; i += 1) {
      events |= world.step(STEP);
      if (!world.state.mara.walking && !world.state.pending) break;
    }
    assert.ok(events & EVENT_WIN, 'lighting the lamp fires EVENT_WIN');
    void EVENT_UNLOCK;
  });
});
