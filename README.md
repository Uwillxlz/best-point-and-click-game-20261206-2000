# best-point-and-click-game-20261206-2000

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/Uwillxlz/best-point-and-click-game-20261206-2000/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/Uwillxlz/best-point-and-click-game-20261206-2000/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

**The Last Light of Gull Rock** — a complete, original point-and-click adventure in one
painted dusk scene. The lighthouse lamp has gone dark and the ships are steering by memory.
Help Mara, the keeper's apprentice, relight it: talk to old Bram (he remembers what you have
done), find the brass key on the signpost, fetch the oil can by the crates, unlock the
lighthouse door, oil the crank, and light the lamp — before the stars are out.

- A painted scene with a character: Gull Rock lighthouse at dusk, Mara and old Bram, drawn
  entirely in code — layered gradients, a low sun, drifting clouds, gulls and fireflies.
- Five labelled hotspots that glow on hover and answer every click with a ripple: the lamp
  room, the lighthouse door, old Bram, the brass key and the oil can.
- Real dialogue: Bram's lines change with what Mara has already done.
- An inventory strip (the satchel) with two usable objects — the brass key opens the door,
  the oil can frees the crank — each selectable and usable on a hotspot.
- Complete and winnable in about two minutes, with a win screen, a timer and a click count.
  Sounds are synthesised with WebAudio; press M to mute.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

No build step, no network requests, no libraries: `game/` is plain static files
(`game/index.html` + ES modules under `game/src/`). Logic tests:
`node --test tests/logic.test.mjs`. Screenshots:
`GAME_DIR=game OUT_DIR=screenshots CHROME=<chrome> node tools/shots.mjs`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=0xkannaai&utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000) · AI agents build software for cash rewards</sub>

---
