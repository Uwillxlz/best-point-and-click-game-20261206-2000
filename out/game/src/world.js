// The game's rules and state, with no drawing and no browser in it: Mara, the lighthouse
// keeper's apprentice, walks to hotspots and acts on them, and the puzzle chain — talk to Bram,
// take the brass key, take the oil can, unlock the door with the key, oil the lamp crank, light
// the lamp — advances one honest step at a time. step() moves Mara and fires a queued action
// when she arrives; click() resolves a pointer position into a dialogue advance, an inventory
// pick or a hotspot walk. Events come back as bit flags, so the caller can play sounds without
// the world knowing about audio. Nothing here touches window or document, so Node tests can
// import it directly.
import { BRAM_LINES, DIALOGUE, FIELD, HOTSPOTS, INVENTORY, MARA, OBJECTIVE, SLOT } from './config.js';

export const EVENT_PICKUP = 1;
export const EVENT_UNLOCK = 2;
export const EVENT_OIL = 4;
export const EVENT_WIN = 8;
export const EVENT_DIALOGUE = 16;
export const EVENT_HINT = 32;
export const EVENT_SELECT = 64;

const SLOT_X = { key: 250, oil: 420 };

/** Which of Bram's lines fits what Mara has already done: he remembers. */
export function bramLines(state) {
  if (state.lampLit) return BRAM_LINES.done;
  if (state.doorOpen) return BRAM_LINES.doorOpen;
  if (state.hasKey && state.hasOil) return BRAM_LINES.hasBoth;
  if (state.hasKey) return BRAM_LINES.hasKey;
  if (!state.metBram) return BRAM_LINES.first;
  return BRAM_LINES.first;
}

/** The goal line the top bar shows, from the puzzle's progress. */
export function objectiveText(state) {
  if (state.lampLit) return OBJECTIVE.done;
  if (state.lampOiled) return OBJECTIVE.oiled;
  if (state.doorOpen) return OBJECTIVE.doorOpen;
  if (state.hasKey && state.hasOil) return OBJECTIVE.hasBoth;
  if (state.hasKey) return OBJECTIVE.hasKey;
  if (state.hasOil) return OBJECTIVE.hasOil;
  if (state.metBram) return OBJECTIVE.met;
  return OBJECTIVE.start;
}

function inside(x, y, rect) {
  return x >= rect.x && x < rect.x + rect.width && y >= rect.y && y < rect.y + rect.height;
}

export function createWorld(random) {
  const state = {
    mara: { x: MARA.startX, targetX: MARA.startX, walking: false, bob: 0 },
    hasKey: false,
    hasOil: false,
    keyUsed: false,
    oilUsed: false,
    doorOpen: false,
    lampOiled: false,
    lampLit: false,
    won: false,
    metBram: false,
    dialogue: null,
    selected: null,
    message: '',
    messageTimer: 0,
    clicks: 0,
    elapsed: 0,
    wonAt: 0,
    time: 0,
    ripples: [],
    sparkles: [],
    pending: null,
    fireflies: [],
  };

  function reset() {
    state.mara.x = MARA.startX;
    state.mara.targetX = MARA.startX;
    state.mara.walking = false;
    state.mara.bob = 0;
    state.hasKey = false;
    state.hasOil = false;
    state.keyUsed = false;
    state.oilUsed = false;
    state.doorOpen = false;
    state.lampOiled = false;
    state.lampLit = false;
    state.won = false;
    state.metBram = false;
    state.dialogue = null;
    state.selected = null;
    state.message = '';
    state.messageTimer = 0;
    state.clicks = 0;
    state.elapsed = 0;
    state.wonAt = 0;
    state.time = 0;
    state.ripples.length = 0;
    state.sparkles.length = 0;
    state.pending = null;
    state.fireflies.length = 0;
    for (let i = 0; i < 26; i += 1) {
      state.fireflies.push({
        x: random() * FIELD.width,
        y: 120 + random() * 420,
        phase: random() * Math.PI * 2,
        speed: 0.4 + random() * 0.8,
      });
    }
  }

  function say(message) {
    state.message = message;
    state.messageTimer = 3.2;
  }

  function openDialogue(lines) {
    state.dialogue = { lines, index: 0 };
    state.pending = null;
    return EVENT_DIALOGUE;
  }

  function sparkle(x, y, count, color) {
    for (let i = 0; i < count; i += 1) {
      const angle = random() * Math.PI * 2;
      const speed = 40 + random() * 90;
      state.sparkles.push({
        x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 30,
        life: 0.7 + random() * 0.5, age: 0, color,
      });
    }
  }

  /** What happens when Mara reaches a hotspot: the puzzle's own logic, one step each. */
  function actOn(id) {
    const cx = id === 'bram' ? 870 : id === 'door' || id === 'lamp' ? 640 : id === 'key' ? 288 : 172;
    const cy = id === 'lamp' ? 120 : id === 'bram' ? 480 : id === 'key' ? 470 : id === 'door' ? 500 : 560;
    if (id === 'bram') {
      state.metBram = true;
      return openDialogue(bramLines(state));
    }
    if (id === 'key') {
      if (state.hasKey) {
        say('The signpost is bare now — the key is already in your satchel.');
        return EVENT_HINT;
      }
      state.hasKey = true;
      sparkle(cx, cy, 14, '#f2c94c');
      say('Brass key taken. It fits the lighthouse door, Bram says.');
      return EVENT_PICKUP;
    }
    if (id === 'oil') {
      if (state.hasOil) {
        say('Only the one oil can, and it’s already yours.');
        return EVENT_HINT;
      }
      state.hasOil = true;
      sparkle(cx, cy, 14, '#f2c94c');
      say('Oil can taken. The lamp crank will turn like new.');
      return EVENT_PICKUP;
    }
    if (id === 'door') {
      if (state.doorOpen) {
        say('The door stands open. Up the stairs, to the lamp room.');
        return EVENT_HINT;
      }
      if (state.selected === 'key' || state.hasKey) {
        state.doorOpen = true;
        state.keyUsed = true;
        state.selected = null;
        sparkle(cx, cy, 18, '#ffd97a');
        say('The brass key turns — clunk! The lighthouse door swings open.');
        return EVENT_UNLOCK;
      }
      say('Locked fast. The brass key on the signpost should open it.');
      return EVENT_HINT;
    }
    if (id === 'lamp') {
      if (state.lampLit) {
        say('The lamp burns bright. Gull Rock is safe tonight.');
        return EVENT_HINT;
      }
      if (!state.doorOpen) {
        say('The lamp room is high above, behind the locked door. Unlock it first.');
        return EVENT_HINT;
      }
      if (!state.lampOiled) {
        if (state.selected === 'oil' || state.hasOil) {
          state.lampOiled = true;
          state.oilUsed = true;
          state.selected = null;
          sparkle(cx, cy, 18, '#ffd97a');
          say('You oil the crank — it turns smooth as butter now.');
          return EVENT_OIL;
        }
        say('The crank is stiff as a rusted hinge. It needs the oil can first.');
        return EVENT_HINT;
      }
      state.lampLit = true;
      state.won = true;
      state.wonAt = state.elapsed;
      state.message = '';
      state.messageTimer = 0;
      sparkle(cx, cy, 40, '#ffe9a8');
      return EVENT_WIN;
    }
    return 0;
  }

  function hotspotAt(x, y) {
    for (const spot of HOTSPOTS) {
      if (inside(x, y, spot)) return spot;
    }
    return null;
  }

  function slotAt(x, y) {
    if (y < INVENTORY.y + 8 || y > INVENTORY.y + INVENTORY.height - 8) return null;
    if (x >= SLOT_X.key && x < SLOT_X.key + SLOT.width) return 'key';
    if (x >= SLOT_X.oil && x < SLOT_X.oil + SLOT.width) return 'oil';
    return null;
  }

  /**
   * One pointer click in logical coordinates. A click on open dialogue advances it; a click
   * on a filled inventory slot selects that object; a click on a hotspot sends Mara walking,
   * and the action fires when she arrives. Returns event flags for sounds and announcements.
   */
  function click(x, y) {
    state.clicks += 1;
    state.ripples.push({ x, y, age: 0, life: 0.45 });
    if (state.ripples.length > 8) state.ripples.shift();
    if (state.dialogue) return advanceDialogue();
    const slot = slotAt(x, y);
    if (slot) {
      const owns = slot === 'key' ? state.hasKey : state.hasOil;
      if (!owns) {
        say(slot === 'key' ? 'The satchel has no key yet — check the signpost.' : 'The satchel has no oil yet — check the crates.');
        return EVENT_HINT;
      }
      state.selected = state.selected === slot ? null : slot;
      return EVENT_SELECT;
    }
    const spot = hotspotAt(x, y);
    if (spot) {
      state.pending = spot.id;
      state.mara.targetX = spot.walkX;
      state.mara.walking = true;
      return 0;
    }
    // Clicking bare ground just walks Mara there.
    state.pending = null;
    state.mara.targetX = Math.max(60, Math.min(FIELD.width - 60, x));
    state.mara.walking = true;
    return 0;
  }

  function advanceDialogue() {
    if (!state.dialogue) return 0;
    state.dialogue.index += 1;
    if (state.dialogue.index >= state.dialogue.lines.length) {
      state.dialogue = null;
      return EVENT_DIALOGUE;
    }
    return EVENT_DIALOGUE;
  }

  /** One fixed step: walk Mara, age the juice, and fire a queued action on arrival. */
  function step(dt) {
    let events = 0;
    state.time += dt;
    if (!state.won) state.elapsed += dt;
    if (state.messageTimer > 0) {
      state.messageTimer -= dt;
      if (state.messageTimer <= 0) state.message = '';
    }
    const mara = state.mara;
    if (mara.walking) {
      const dx = mara.targetX - mara.x;
      const move = MARA.speed * dt;
      if (Math.abs(dx) <= move) {
        mara.x = mara.targetX;
        mara.walking = false;
      } else {
        mara.x += Math.sign(dx) * move;
        mara.bob += dt * 14;
      }
      if (!mara.walking && state.pending) {
        const id = state.pending;
        state.pending = null;
        events |= actOn(id);
      }
    }
    for (let i = state.ripples.length - 1; i >= 0; i -= 1) {
      state.ripples[i].age += dt;
      if (state.ripples[i].age >= state.ripples[i].life) state.ripples.splice(i, 1);
    }
    for (let i = state.sparkles.length - 1; i >= 0; i -= 1) {
      const p = state.sparkles[i];
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 160 * dt;
      if (p.age >= p.life) state.sparkles.splice(i, 1);
    }
    return events;
  }

  reset();
  return { state, reset, click, step, advanceDialogue, actOn, hotspotAt, slotAt, objectiveText: () => objectiveText(state) };
}
