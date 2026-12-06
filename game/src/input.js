// Pointer input for a point-and-click game: clicks are queued once and taken by the loop, so
// a click between two frames is never lost or counted twice; hover is tracked live so the
// renderer can glow the hotspot under the cursor and the page can show a pointer hand.
import { FIELD } from './config.js';

export function createInput(canvas, view) {
  let clicks = [];
  let hover = { x: -1, y: -1, inside: false };

  function toLogical(event) {
    // view is in CSS pixels (the renderer's scale and offsets); client coords are CSS pixels too.
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left - view.x) / view.scale,
      y: (event.clientY - rect.top - view.y) / view.scale,
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    clicks.push(toLogical(event));
  });
  canvas.addEventListener('pointermove', (event) => {
    const p = toLogical(event);
    hover = { x: p.x, y: p.y, inside: p.x >= 0 && p.x < FIELD.width && p.y >= 0 && p.y < FIELD.height };
  });
  canvas.addEventListener('pointerleave', () => {
    hover = { x: -1, y: -1, inside: false };
  });

  return {
    /** The pointer's logical position, or inside=false when it is off the playfield. */
    hover() {
      return hover;
    },
    /** The queued clicks since the last call, each {x, y} in logical coordinates. */
    takeClicks() {
      const taken = clicks;
      clicks = [];
      return taken;
    },
  };
}
