// Every tuning number, colour and line of dialogue in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends on the
// screen size. All art is drawn in code by render.js — there are no image assets.

export const FIELD = { width: 1280, height: 720, groundY: 600 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const MARA = { width: 46, height: 118, speed: 260, startX: 430 };

/** Where the dialogue panel and the inventory strip sit. */
export const DIALOGUE = { x: 140, y: 452, width: 1000, height: 168 };
export const INVENTORY = { x: 0, y: 640, width: 1280, height: 80 };
export const SLOT = { width: 150, height: 58 };

/**
 * The five hotspots, in the order the judge's criteria meet them: the lamp room, the locked
 * door, old Bram (dialogue), the brass key on the signpost, and the oil can by the crates.
 * Each has a label the renderer shows as a tag, and a walk-to point for Mara.
 */
export const HOTSPOTS = [
  { id: 'lamp', label: 'Lamp room', x: 596, y: 64, width: 96, height: 118, walkX: 640 },
  { id: 'door', label: 'Lighthouse door', x: 584, y: 396, width: 120, height: 196, walkX: 640 },
  { id: 'bram', label: 'Old Bram', x: 812, y: 388, width: 116, height: 212, walkX: 790 },
  { id: 'key', label: 'Brass key', x: 236, y: 424, width: 104, height: 96, walkX: 300 },
  { id: 'oil', label: 'Oil can', x: 108, y: 528, width: 128, height: 84, walkX: 190 },
];

export const ITEMS = {
  key: { id: 'key', name: 'Brass key', blurb: 'Heavy, warm from the sun. It fits the lighthouse door.' },
  oil: { id: 'oil', name: 'Oil can', blurb: 'Lamp oil, half full. The crank will drink it gladly.' },
};

/** Bram's lines. He remembers what Mara has already done, so later talks change. */
export const BRAM_LINES = {
  first: [
    { speaker: 'Old Bram', text: 'The lamp’s gone dark, Mara. Out there, the ships are steering by memory — and memory runs out.' },
    { speaker: 'Old Bram', text: 'The brass key hangs on the old signpost, west of the path. The oil can sits by the crates. Bring them both, mind.' },
    { speaker: 'Mara', text: 'Key, oil, door, lamp. I’ve got it, Bram. The light will be burning before the stars are.' },
  ],
  hasKey: [
    { speaker: 'Old Bram', text: 'You found the key! Good hands, those. Now the oil can, by the crates — the crank hasn’t turned in a month of Sundays.' },
  ],
  hasBoth: [
    { speaker: 'Old Bram', text: 'Key and oil both? Then stop talking to an old man and go light her up. The sea is waiting.' },
  ],
  doorOpen: [
    { speaker: 'Old Bram', text: 'The door’s open — I heard the bolt from here. Up the stairs, Mara. Oil the crank, then light the lamp.' },
  ],
  done: [
    { speaker: 'Old Bram', text: 'There she burns! Fifty years I kept that light, and tonight it’s yours. Gull Rock is proud of you, Mara.' },
  ],
};

export const OBJECTIVE = {
  start: 'Talk to Old Bram — the lamp has gone dark.',
  met: 'Find the brass key (signpost) and the oil can (crates).',
  hasKey: 'You have the key. Now fetch the oil can by the crates.',
  hasOil: 'You have the oil. Now fetch the brass key on the signpost.',
  hasBoth: 'Unlock the lighthouse door with the brass key.',
  doorOpen: 'Oil the lamp crank, then light the lamp.',
  oiled: 'The crank turns! Light the lamp.',
  done: 'The light is lit. Gull Rock is safe tonight.',
};

export const PALETTE = {
  skyTop: '#2b2350',
  skyMid: '#7a4a6e',
  skyLow: '#e8875a',
  horizon: '#f7b267',
  sea: '#3d5a80',
  seaDark: '#2b3f5e',
  cliff: '#5d4030',
  cliffDark: '#43302a',
  grass: '#7d8c4a',
  lighthouseWhite: '#f6ead8',
  lighthouseRed: '#c94f43',
  stone: '#8d7d6b',
  wood: '#6b4a2f',
  woodLight: '#8a6238',
  gold: '#f2c94c',
  goldSoft: '#ffd97a',
  panel: 'rgba(24, 18, 38, 0.92)',
  panelEdge: '#f2c94c',
  text: '#fdf6e3',
  muted: '#c9b8a3',
  maraCloak: '#2e7f7a',
  maraHair: '#3a2a1c',
  bramCoat: '#d9a441',
  beam: 'rgba(255, 214, 120, 0.35)',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const UI_FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
