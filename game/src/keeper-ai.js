// The Keeper of the Four Currents: a readable opponent. Its intent is always
// face-up, its element follows a visible cycle, and its habits are learnable:
// it mends when hurt, guards after taking a heavy strike, and surges before
// its biggest blows. Read the intent, then counter it.

import { ELEMENT_ORDER } from "./cards.js";

export const DIFFICULTIES = {
  calm: { id: "calm", name: "Calm", keeperLife: 30, powerScale: 0.8, blurb: "A gentle tide. Learn the currents." },
  standard: { id: "standard", name: "Standard", keeperLife: 36, powerScale: 1, blurb: "The Keeper as it was meant to be fought." },
  tempest: { id: "tempest", name: "Tempest", keeperLife: 44, powerScale: 1.25, blurb: "The storm does not hold back." },
};

const INTENT_NAMES = {
  attack: { ember: "Cinderfall", grove: "Thornlash", storm: "Skyfall Bolt", tide: "Crushing Wave" },
  guard: { ember: "Wall of Coals", grove: "Bark Bastion", storm: "Cyclone Veil", tide: "Pearl Bulwark" },
  mend: { ember: "Phoenix Breath", grove: "Sap Renewal", storm: "Second Wind", tide: "Tidal Mending" },
  surge: { ember: "Stoke the Furnace", grove: "Deep Roots", storm: "Gathering Thunder", tide: "Rising Swell" },
};

export function elementForRound(round) {
  return ELEMENT_ORDER[(round - 1) % ELEMENT_ORDER.length];
}

export function nextElement(round) {
  return ELEMENT_ORDER[round % ELEMENT_ORDER.length];
}

// state: { round, keeperLife, keeperMaxLife, lastStrike, surgeBonus, difficulty }
export function chooseIntent(state, rng) {
  const element = elementForRound(state.round);
  const scale = DIFFICULTIES[state.difficulty].powerScale;
  const hurt = state.keeperLife <= state.keeperMaxLife * 0.35;
  const roll = rng();

  let kind = "attack";
  if (hurt && roll < 0.35 && state.round > 2) kind = "mend";
  else if (state.lastStrike >= 9 && roll < 0.55) kind = "guard";
  else if (state.round % 4 === 3 && roll < 0.6) kind = "surge";
  else if (roll > 0.88) kind = "guard";

  const base = { attack: 6 + state.round, guard: 7 + Math.floor(state.round / 2), mend: 7, surge: 0 }[kind];
  let power = Math.round(base * scale);
  if (kind === "attack") power += state.surgeBonus;
  if (kind === "attack") power = Math.min(power, Math.round(17 * scale));

  return {
    kind,
    element,
    power,
    name: INTENT_NAMES[kind][element],
    surgeBonus: kind === "attack" ? state.surgeBonus : 0,
  };
}

export function intentBlurb(intent) {
  switch (intent.kind) {
    case "attack":
      return `Strikes for ${intent.power}. Beat it with your own strike, or shield the difference.`;
    case "guard":
      return `Guards for ${intent.power}. Strike past the shield; pierce cards bite deeper.`;
    case "mend":
      return `Mends ${intent.power} life. Every point of strike still lands.`;
    case "surge":
      return "No strike this round — but its next blow gains +4 power. Hit it now.";
    default:
      return "";
  }
}

export function keeperTaunt(intent, keeperLife, keeperMaxLife) {
  if (keeperLife <= keeperMaxLife * 0.25) return "The currents… slip from my grasp…";
  if (intent.kind === "mend") return "The tide returns what was taken.";
  if (intent.kind === "guard") return "Break yourself upon the shore.";
  if (intent.kind === "surge") return "Feel that? The deep is gathering.";
  return "Read the current, duellist — if you can.";
}
