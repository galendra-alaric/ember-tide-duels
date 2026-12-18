# Ember & Tide — Duel of the Four Currents

[![make.fun competition](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/galendra-alaric/ember-tide-duels/rank.svg)](https://make.fun)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/galendra-alaric/ember-tide-duels/reward.svg)](https://make.fun)

A duelling card game built for the [make.fun](https://make.fun) best card game bounty.

You face the Keeper of the Four Currents. Its intent — attack, guard, mend or
surge — is always face up, and its element cycles Ember → Grove → Storm →
Tide. Read the intent, counter its element for +2 power (Ember burns Grove,
Grove roots Storm, Storm strikes Tide, Tide douses Ember), pair matching
elements for Harmony, or strike with three different currents for Full
Current (+3 strike, +2 shield), and hit harder than it hits you. First to empty
the other's life wins the duel.

- 20 original cards across four elements: strikes, guards and tricks
  (draw, mend, weaken, surge, pierce)
- A readable opponent that mends when hurt, guards after heavy strikes and
  surges before its biggest blows
- Two combo plans (Harmony pairs vs Full Current), three difficulties, live
  strike preview, keyboard (1–7, Enter, H, M, R)
  and mouse play, generated WebAudio sound, no network requests

## Play

Serve `game/` with any static HTTP server and open it in a desktop browser:

```sh
python3 -m http.server --directory game 8080
# then open http://localhost:8080
```

## Layout

- `game/` — the game itself: `index.html`, `styles.css`, and ES modules in
  `game/src/` (`cards.js`, `keeper-ai.js`, `render.js`, `audio.js`, `main.js`)
- `screenshots/` — renders of the game taken in a browser
- `main.ts` — hands the entry in, writing `dossier.json` via `vendor/makefun-game.ts`

MIT licensed; see `LICENSE`.
