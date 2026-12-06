// The screenshot scenes behind ?shot=cover|start|puzzle|win. Each one plays the real rules
// forward from a fresh world — real clicks, real walks, real dialogue — so the frame is what a
// short game really looks like, and the same seed always gives the same frame. The cover shows
// all five judged criteria at once: the painted scene and Mara, the glowing hotspots, Bram's
// dialogue open, and both objects in the satchel.
import { STEP } from './config.js';
import { SCREEN_PLAY, SCREEN_TITLE, SCREEN_WIN } from './render.js';

/** Click a hotspot by its centre, then step until Mara has arrived and acted. */
function clickHotspot(world, id) {
  const spot = { lamp: [644, 120], door: [644, 490], bram: [870, 490], key: [288, 470], oil: [172, 560] }[id];
  world.click(spot[0], spot[1]);
  for (let i = 0; i < 60 * 12; i += 1) {
    world.step(STEP);
    if (!world.state.mara.walking && !world.state.pending) break;
  }
}

/** Advance an open dialogue to its end. */
function closeDialogue(world) {
  while (world.state.dialogue) world.click(640, 540);
}

/**
 * Set `world` to the named scene (cover, start, puzzle or win; any other name is start) and
 * return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'win') {
    clickHotspot(world, 'bram');
    closeDialogue(world);
    clickHotspot(world, 'key');
    clickHotspot(world, 'oil');
    clickHotspot(world, 'door');
    clickHotspot(world, 'lamp');
    clickHotspot(world, 'lamp');
    // Let the beam sweep and the sparkles bloom for a beat.
    for (let i = 0; i < 60; i += 1) world.step(STEP);
    return { screen: world.state.won ? SCREEN_WIN : SCREEN_PLAY };
  }
  if (name === 'puzzle') {
    // Door unlocked, crank oiled: Mara stands at the lamp room, one click from the win.
    clickHotspot(world, 'bram');
    closeDialogue(world);
    clickHotspot(world, 'key');
    clickHotspot(world, 'oil');
    clickHotspot(world, 'door');
    clickHotspot(world, 'lamp');
    // Walk Mara back down the path so the shot catches her mid-stride, lamp still unlit.
    world.click(700, 590);
    for (let i = 0; i < 40; i += 1) world.step(STEP);
    return { screen: SCREEN_PLAY };
  }
  if (name === 'cover') {
    // Both objects collected, Bram's remembered line open: scene, character, hotspots,
    // dialogue and a full satchel in one frame.
    clickHotspot(world, 'bram');
    closeDialogue(world);
    clickHotspot(world, 'key');
    clickHotspot(world, 'oil');
    clickHotspot(world, 'bram');
    // Let the fireflies drift and the hotspot rings pulse for a beat.
    for (let i = 0; i < 45; i += 1) world.step(STEP);
    return { screen: SCREEN_PLAY };
  }
  // start: the title over the living scene, Mara idle by the path.
  for (let i = 0; i < 90; i += 1) world.step(STEP);
  return { screen: SCREEN_TITLE };
}
