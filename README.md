# THIRTEENTH HOUR — escape by rewinding the room

**Every lock you open winds the great clock BACK one hour — and the room rewinds with it.**

You are locked in a keeper's room at an hour that should not exist: XIII. Three locks bar
the door — a brass padlock, a keypad safe, and a symbol dial. But each clue only exists in
one specific hour. Open the cabinet and the clock rewinds to XII: the candle regrows, the
painting's little house lights its windows in a number. Open the safe and it rewinds to XI:
stars rearrange into a constellation that was not there at XIII. Turn the dial in
constellation order and it rewinds to X — dawn, and the door swings open. You do not escape
forwards. You escape by rewinding the room to before it was locked.

## The numbers

- **60 campaign rooms** — 12 themes (Star Observatory, Midnight Library, Glass Greenhouse,
  Clockwork Hall, Sunken Aquarium, Vanity Atelier, Ember Forge, Ice Palace, Desert Mirage,
  Moon Garden, Crystal Cavern, Lighthouse Keeper's Room) × 5 laps; later laps lengthen the
  safe code to 5 digits and the dial to 4 symbols.
- **560 rooms solver-checked** by a headless autotest (all 60 campaign + 500 extra seeds,
  0 failures): key spot searchable, code well-formed, dial order a true permutation, and
  the lock chain hour-gated in order — riddle@XIII → brass key → cabinet→XII →
  painting code@XII → keypad safe→XI → constellation@XI → door dial→X.
- **3 locks in one frame**, always visible: padlocked cabinet, keypad safe (keypad drawn on
  the safe), symbol dial on the door with three bolt lights — plus a clue hidden in plain
  sight (the painting, then the constellation) and a full inventory bar.
- **6 hiding spots, 6 riddles, 8 dial symbols**, decoy finds, and a journal that records
  every clue the room gives you.

## Systems

- **Time as the mechanic**: the candle regrows, the plant unblooms, the moon slides back,
  teapot steam sinks at XIII and rises again as hours rewind, dawn arrives at X.
- **3 modes**: Campaign (stars, unlocks, par times), Daily room (date-seeded), Rush
  (escape as many rooms as you can in 10 minutes).
- **Hints** that always point at the current hour's clue, a **journal**, persistent
  progress/stars in localStorage.
- **Synthesized WebAudio**: per-theme ambience that literally rewinds in pitch, a
  backwards-winding clock sound on every lock, keypad/dial/unlock/escape SFX. No audio files.
- **Mouse, touch, and keyboard** (digits, H hint, J journal, Esc). Offline, zero network,
  zero assets: plain canvas + ES modules under `game/`.

## Play

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
node serve.ts        # http://localhost:8080
```

Verify the content yourself:

```sh
node autotest.mjs    # 560 rooms solver-checked, 0 failures
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json
```

MIT licensed. Built for the make.fun escape room bounty
(best-escape-room-game-20261221-1600).
