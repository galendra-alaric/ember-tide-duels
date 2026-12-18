// The Keepers of the Four Currents: readable opponents. Their intent is
// always face-up, its element follows a visible cycle starting from the
// Keeper's own current, each Keeper leans on a signature habit, and below
// half life a Keeper enters its Second Current — enraged intents that hit
// harder and surge before the biggest blows. Read the intent, then counter.

import { ELEMENT_ORDER } from "./cards.js";
import { isEnraged } from "./campaign.js";

export const DIFFICULTIES = {
  calm: { id: "calm", name: "Calm", keeperLife: 30, lifeScale: 0.85, powerScale: 0.8, blurb: "A gentle tide. Learn the currents." },
  standard: { id: "standard", name: "Standard", keeperLife: 36, lifeScale: 1, powerScale: 1, blurb: "The Keepers as they were meant to be fought." },
  tempest: { id: "tempest", name: "Tempest", keeperLife: 44, lifeScale: 1.2, powerScale: 1.25, blurb: "The storm does not hold back." },
};

const INTENT_NAMES = {
  attack: { ember: "Cinderfall", grove: "Thornlash", storm: "Skyfall Bolt", tide: "Crushing Wave" },
  guard: { ember: "Wall of Coals", grove: "Bark Bastion", storm: "Cyclone Veil", tide: "Pearl Bulwark" },
  mend: { ember: "Phoenix Breath", grove: "Sap Renewal", storm: "Second Wind", tide: "Tidal Mending" },
  surge: { ember: "Stoke the Furnace", grove: "Deep Roots", storm: "Gathering Thunder", tide: "Rising Swell" },
};

export function elementForRound(round, keeperElement = "ember") {
  const offset = Math.max(0, ELEMENT_ORDER.indexOf(keeperElement));
  return ELEMENT_ORDER[(offset + round - 1) % ELEMENT_ORDER.length];
}

export function nextElement(round, keeperElement = "ember") {
  const offset = Math.max(0, ELEMENT_ORDER.indexOf(keeperElement));
  return ELEMENT_ORDER[(offset + round) % ELEMENT_ORDER.length];
}

// state: { round, keeperLife, keeperMaxLife, lastStrike, surgeBonus,
//          difficulty, keeper } — keeper is the campaign profile (or null
//          for a single duel against the classic Keeper).
export function chooseIntent(state, rng) {
  const keeper = state.keeper || null;
  const element = elementForRound(state.round, keeper ? keeper.element : "ember");
  const scale = DIFFICULTIES[state.difficulty].powerScale;
  const enraged = isEnraged(state.keeperLife, state.keeperMaxLife);
  const hurt = state.keeperLife <= state.keeperMaxLife * 0.35;
  const habit = keeper ? keeper.habit : "attack";
  const roll = rng();

  let kind = "attack";
  if (hurt && roll < (habit === "mend" ? 0.5 : 0.35) && state.round > 2) kind = "mend";
  else if (state.lastStrike >= 9 && roll < (habit === "guard" ? 0.7 : 0.55)) kind = "guard";
  else if (state.round % 4 === 3 && roll < (habit === "surge" ? 0.8 : 0.6)) kind = "surge";
  else if (enraged && roll > 0.78) kind = "surge";
  else if (roll > (habit === "guard" ? 0.8 : 0.88)) kind = "guard";
  else if (habit === "attack" && roll > 0.94) kind = "surge";

  const powerBonus = keeper ? keeper.powerBonus : 0;
  const base = { attack: 8 + state.round + powerBonus, guard: 8 + Math.floor(state.round / 2) + powerBonus, mend: 7 + powerBonus, surge: 0 }[kind];
  let power = Math.round(base * scale);
  if (enraged && (kind === "attack" || kind === "guard")) power += 2;
  if (kind === "attack") power += state.surgeBonus;
  if (kind === "attack") power = Math.min(power, Math.round(20 * scale) + powerBonus);
  if (kind === "guard") power = Math.min(power, Math.round(13 * scale) + powerBonus);

  return {
    kind,
    element,
    power,
    name: INTENT_NAMES[kind][element],
    surgeBonus: kind === "attack" ? state.surgeBonus : 0,
    enraged,
  };
}

export function intentBlurb(intent) {
  const enragedNote = intent.enraged ? "Enraged — Second Current: +2 power and surges more often. " : "";
  switch (intent.kind) {
    case "attack":
      return `${enragedNote}Strikes for ${intent.power}. Beat it with your own strike, or shield the difference.`;
    case "guard":
      return `${enragedNote}Guards for ${intent.power}. Strike past the shield; pierce cards bite deeper.`;
    case "mend":
      return `${enragedNote}Mends ${intent.power} life. Every point of strike still lands.`;
    case "surge":
      return `${enragedNote}No strike this round — but its next blow gains +4 power. Hit it now.`;
    default:
      return enragedNote;
  }
}

export function keeperTaunt(intent, keeperLife, keeperMaxLife, keeper = null) {
  if (keeper) {
    if (keeperLife <= keeperMaxLife * 0.25) return keeper.taunts.low;
    if (intent.enraged) return keeper.taunts.enraged;
    return keeper.taunts[intent.kind] || keeper.intro;
  }
  if (keeperLife <= keeperMaxLife * 0.25) return "The currents… slip from my grasp…";
  if (intent.kind === "mend") return "The tide returns what was taken.";
  if (intent.kind === "guard") return "Break yourself upon the shore.";
  if (intent.kind === "surge") return "Feel that? The deep is gathering.";
  return "Read the current, duellist — if you can.";
}
