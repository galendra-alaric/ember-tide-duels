# Ember & Tide — Duel of the Four Currents

[![make.fun competition](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/galendra-alaric/ember-tide-duels/rank.svg)](https://make.fun)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/galendra-alaric/ember-tide-duels/reward.svg)](https://make.fun)

A three-mode campaign card game built for the [make.fun](https://make.fun) best card game bounty.

Duel the **four Keepers** — Vesskar of Embers, Mother Bramble of the
Grove, Kaelith of Storms and the Drowned Queen of Tides. Each Keeper's
intent — attack, guard, mend or surge — is always face up, and its element
cycles from its own current. Read the intent, counter its element for +2
power (Ember burns Grove, Grove roots Storm, Storm strikes Tide, Tide
douses Ember), pair matching elements for Harmony, or strike with three
different currents for Full Current (+3 strike, +2 shield), and hit harder
than it hits you. Below half life a Keeper turns **Enraged** (its Second
Current: +2 power, more surges).

- **3 modes on the title screen** — ⚔ **Campaign** (four Keepers in a row,
  mend 12 between duels), ∞ **Endless Tides** (the Keepers return in
  endless waves, +5 life per wave and +1 intent power every second wave;
  mend 8 and draft after every victory, deeper waves score more, the run
  ends only when you fall), and a classic single duel; three difficulties
- **Draft 1 of 4 after every victory** — a rare/epic card for your deck, a
  relic, or a **⚒ Forge upgrade** that permanently reforges a strike or
  guard already in your deck at +2 power (twice per card, +4 total,
  badged on the table); life, deck, relics and forged cards carry over
- **44 original cards** across four elements — 26 starter cards plus 18
  rare/epic draft cards — with rarity gems and four status keywords:
  **Burn** (damage each round), **Root** (intent −2 per stack), **Static**
  (bonus on a countering strike), **Soak** (shield + mend each round)
- **11 relics** to draft (Harmony energy, counter bonus, Burn/Root
  amplifiers, a once-per-run Second Wind, …), shown on the table strip
  next to the campaign/wave progress
- Four readable Keepers with signature habits (attack, guard, surge, mend),
  taunts, an enrage phase, and rising life/power
- Every card carries its own procedurally painted art scene (element
  terrain plus a horned, winged, finned or antlered creature; shields for
  guards, portals for tricks), each Keeper wears a distinct crown — ember
  horns, grove antlers, a storm crest, a tide diadem — and the table is
  laid out so card cost, power, element and the Keeper's intent stay
  readable even at thumbnail size
- **Momentum & Current Gambit** — clean hits (wound the Keeper, take no
  damage) build Momentum; spend 3 (key G) to double Harmony / Full Current /
  Static combo power for one round, at the price of +3 power on the Keeper's
  next intent. Taking damage loses 2 Momentum
- **Adaptive Ward** — each Keeper learns: the element you strike with most
  becomes Warded (−2 power on those strikes), so rotating currents beats
  spamming one element. Both systems show live on the table banner
- Live strike preview with combo banner, keyboard (1–7, Enter, G, H, M, R)
  and mouse play, generated WebAudio sound, no network requests

## Play

Serve `game/` with any static HTTP server and open it in a desktop browser:

```sh
python3 -m http.server --directory game 8080
# then open http://localhost:8080
```

Add `?seed=42` to replay the same campaign shuffle.

## Layout

- `game/` — the game itself: `index.html`, `styles.css`, and ES modules in
  `game/src/` (`cards.js` pool/rarity, `campaign.js` Keepers/draft/relics,
  `endless.js` Endless Tides waves, `forge.js` Forge upgrades,
  `effects.js` status keywords, `keeper-ai.js`, `render.js`, `audio.js`,
  `main.js`)
- `screenshots/` — renders of the game taken in a browser during real play
- `main.ts` — hands the entry in, writing `dossier.json` via `vendor/makefun-game.ts`

MIT licensed; see `LICENSE`.
